#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
prepareArmMaps.py: one galaxy's young light, old light and dust on the fitter's grid, plus the
curator's full-extent backdrop (<work>/<id>/full/{photo.png,column.f32,coverage.u8,column.json}).
From a full-extent build folder (starless.fits) or, without one, from a preset's guides.
Usage: uv run --script prepareArmMaps.py <work> <id> (--build <dir> | --preset <preset.json> <kpc>)
"""

import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

import armFrame as frame

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
# g/r percentile read as the colour of an old population, as in extractGalaxyLight.py.
OLD_COLOUR = 15


def from_build(folder):
    from astropy.io import fits
    from astropy.wcs import WCS
    import extractGalaxyDust as dust

    with open(os.path.join(folder, "seed.json")) as handle:
        entry = json.load(handle)[0]
    with fits.open(os.path.join(folder, "derived", "starless.fits"), memmap=False) as hdus:
        g, r = (np.nan_to_num(band.astype(np.float32)) for band in hdus[0].data[:2])
        wcs = WCS(hdus[0].header).celestial
    rows, columns = np.mgrid[0 : g.shape[0], 0 : g.shape[1]]
    x, y = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
    radius = np.hypot(x, y)
    hidden = np.zeros(g.shape, bool)
    for cx, cy, size in entry.get("maskDisc", []):
        hidden |= np.hypot(x - cx, y - cy) < size * 1.3
    disc = (radius < 0.6) & ~hidden & (r > np.percentile(r[radius < 0.8], 30))
    colour = np.percentile(g[disc] / np.maximum(r[disc], 1e-6), OLD_COLOUR)
    young = (g - colour * r) / 2
    total = (g + r) / 2
    # The sky's scatter at the fitter's smoothing, from beyond the disc.
    far = (radius > 1.02) & ~hidden
    noise = lambda a: float(1.4826 * np.median(np.abs(ndimage.gaussian_filter(a, 4)[far] - np.median(a[far]))))
    sky = lambda a: float(np.median(a[far])) if far.sum() > 1000 else 0.0

    # Each polar cell is the mean of 3 x 3 samples of the photo.
    offsets = (np.arange(3) + 0.5) / 3
    polar = {}
    for name, image in (("young", young - sky(young)), ("total", total - sky(total))):
        acc = 0
        for dj in offsets:
            ln = frame.V_MIN + (np.arange(frame.NR) + dj) * frame.DV
            for di in offsets:
                angle = (np.arange(frame.NA) + di) * frame.DU
                px = np.outer(np.exp(ln), np.cos(angle))
                py = np.outer(np.exp(ln), np.sin(angle))
                cx, cy = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, px, py))
                acc = acc + ndimage.map_coordinates(image, [cy, cx], order=1)
        polar[name] = (acc / 9).astype(np.float32)
    masked = np.zeros((frame.NR, frame.NA), bool)
    angle = (np.arange(frame.NA) + 0.5) * frame.DU
    px, py = np.outer(frame.ring_radius(), np.cos(angle)), np.outer(frame.ring_radius(), np.sin(angle))
    for cx, cy, size in entry.get("maskDisc", []):
        masked |= np.hypot(px - cx, py - cy) < size
    old = np.maximum(polar["total"] - np.maximum(polar["young"], 0), 0)

    derived = os.path.join(folder, "derived")
    with open(os.path.join(derived, "column.json")) as handle:
        grid = json.load(handle)
    column = np.fromfile(os.path.join(derived, "column.f32"), np.float32).reshape(grid["rings"], grid["az"])
    covered = np.fromfile(os.path.join(derived, "coverage.u8"), np.uint8).reshape(column.shape)
    # `source.u8` 1: measured by the sharp (JWST) map; the wide one outside is too coarse for lanes.
    source = np.fromfile(os.path.join(derived, "source.u8"), np.uint8).reshape(column.shape)
    bar = None
    with open(os.path.join(derived, "light.json")) as handle:
        light = json.load(handle)
    if "bar" in light:
        bar = {"angle": light["bar"]["angle"], "length": light["bar"]["length"]}
    maps = {"young": polar["young"], "old": old, "total": polar["total"], "masked": masked}
    info = {
        "bar": bar,
        "youngNoise": noise(young),
        "totalNoise": noise(total),
        "builtAt": os.path.getmtime(os.path.join(derived, "starless.fits")),
        "source": "Legacy g,r at full extent (starless.fits), sharp full-extent dust column",
    }
    return maps, column, covered, source == 1, grid, info


def guide_map(guide, key):
    values = (np.array(guide[key], np.float32) / 255) ** 2 * guide[key + "Max"]
    return values.reshape(guide["rings"], guide["az"])


def resample_guide(values, r_min):
    """A guide's polar map on the fitter's grid."""
    rows = (1 - np.log(frame.ring_radius()) / np.log(r_min)) * values.shape[0] - 0.5
    # Clipped: "grid-wrap" is for the angle, and would blend the outer ring with the centre.
    rows = np.clip(rows, 0, values.shape[0] - 1)
    columns = (np.arange(frame.NA) + 0.5) / frame.NA * values.shape[1] - 0.5
    return ndimage.map_coordinates(values, np.meshgrid(rows, columns, indexing="ij"), order=1, mode="grid-wrap")


def from_preset(path):
    with open(path) as handle:
        fields = json.load(handle)["f"]
    light = fields["lightGuide"]
    young, old = (resample_guide(guide_map(light, k), light["rMin"]) for k in ("young", "old"))
    # A preset's dust is a coarse guide or a donor's: no lane is read off it.
    column = np.zeros((frame.NR, frame.NA), np.float32)
    total = young + old
    maps = {"young": young, "old": old, "total": total, "masked": np.zeros(total.shape, bool)}
    outer = total[frame.ring_radius() > 0.9]
    info = {
        "bar": None,
        "youngNoise": float(np.percentile(outer, 20)),
        "totalNoise": float(np.percentile(outer, 20)),
        "builtAt": os.path.getmtime(path),
        "source": f"preset guides of {light['rings']} x {light['az']} cells (no full-resolution photo)",
    }
    grid = {"az": frame.NA, "rings": frame.NR, "rMin": frame.R_MIN, "rMax": 1.0}
    full = np.ones(column.shape, np.uint8)
    return maps, column, full, full == 0, grid, info


def backdrop(maps, size=1000):
    """Face-on light, radius 1 = 500 px from the centre of a 1000 px square: blue is young."""
    top = np.percentile(maps["total"][frame.ring_radius() > 0.08], 99.3)
    stretch = lambda a: np.clip(np.arcsinh(20 * np.clip(a / top, 0, None)) / np.arcsinh(20), 0, 1)
    total = frame.disc_picture(maps["total"], size, extent=1)
    young = frame.disc_picture(np.maximum(maps["young"], 0), size, extent=1)
    grey, blue = stretch(total), stretch(young * 3)
    rgb = np.dstack([grey * 0.9, grey * 0.92, np.clip(grey * 0.9 + 0.5 * blue, 0, 1)])
    return Image.fromarray((rgb * 255).astype(np.uint8))


def main(work, galaxy, kind, source, kpc=None):
    maps, column, covered, sharp, grid, info = from_build(source) if kind == "--build" else from_preset(source)
    if kpc:
        info["radiusKpc"] = float(kpc)
    folder = os.path.join(work, galaxy)
    full = os.path.join(folder, "full")
    os.makedirs(full, exist_ok=True)
    # Dust on the fitter's grid, from the column's own grid.
    rows = (1 - np.log(frame.ring_radius()) / np.log(grid["rMin"])) * grid["rings"] - 0.5
    columns = (np.arange(frame.NA) + 0.5) / frame.NA * grid["az"] - 0.5
    at = np.meshgrid(rows, columns, indexing="ij")
    maps["dust"] = ndimage.map_coordinates(column, at, order=1, mode="grid-wrap")
    maps["covered"] = ndimage.map_coordinates(covered.astype(np.float32), at, order=0, mode="grid-wrap") > 0
    maps["sharp"] = ndimage.map_coordinates(sharp.astype(np.float32), at, order=0, mode="grid-wrap") > 0
    np.savez(os.path.join(folder, "maps.npz"), **maps)
    with open(os.path.join(folder, "info.json"), "w") as handle:
        json.dump(info, handle)
    backdrop(maps).save(os.path.join(full, "photo.png"))
    column.astype(np.float32).tofile(os.path.join(full, "column.f32"))
    covered.astype(np.uint8).tofile(os.path.join(full, "coverage.u8"))
    with open(os.path.join(full, "column.json"), "w") as handle:
        json.dump({k: grid[k] for k in ("az", "rings", "rMin", "rMax")}, handle)
    print(galaxy, "bar", info["bar"], "noise", round(info["youngNoise"], 5))


if __name__ == "__main__":
    main(*sys.argv[1:])
