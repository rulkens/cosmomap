#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
buildFullExtentMaps.py: a galaxy's dust column and light out to its full radius. Dust is the sharp
map inside its footprint and the wide infrared one (Spitzer) outside, brought to its scale where
both measure. Writes <work>/<id>/derived/{column.f32,coverage.u8,column.json,source.u8,light.json}.
Usage: uv run --script tools/galaxy-dust/fullExtent/buildFullExtentMaps.py <wideSeed.json> <work>
       <id> <sharpDerivedDir> <sharpRadiusArcsec>
The wide cutout and the row's files are downloaded into <work>/<id> when absent.
"""

import json
import os
import shutil
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "donors"))
import extractGalaxyDust as dust  # noqa: E402
import extractGalaxyLight as light  # noqa: E402
from fillMasked import fill_masked  # noqa: E402
import prepareGalaxyDonor as donor  # noqa: E402

EXTENTS = "data/seeds/galaxy_extents.seed.json"
# `source.u8`: what measured each cell.
NONE, SHARP, WIDE = 0, 1, 2
# Share of the sharp footprint's radius over which it hands over to the wide map.
HANDOVER = 0.08
# And the cells (rings, azimuths) it is feathered over at its own outline.
FEATHER = (6, 14)
# The wide cutout's side in R25: it has to hold the extent measurement's sky annulus.
WIDE_R25 = 5.2
# The light's own cutout: pixels across, and its side in full radii.
LIGHT_SIDE, LIGHT_SPAN = 1200, 2.3
# Rings and azimuths of a full-extent light guide; both divide the column map's 512 x 1536.
LIGHT_GRID = (128, 384)


# A companion's halo reaches past the circle the seed masks it with.
COMPANION_GROWTH = 1.3


def companion_mask(entry, x, y):
    """Which disc points another galaxy covers (`maskDisc`: x, z, radius in disc radii)."""
    mask = np.zeros(np.broadcast(x, y).shape, bool)
    for cx, cy, size in entry["maskDisc"]:
        mask |= np.hypot(x - cx, y - cy) < size * COMPANION_GROWTH
    return mask


def band_mask(entry, x, y):
    """Which disc points lie under a straight detector streak of the wide map (`maskBand`: x0, z0,
    x1, z1, half width in disc radii)."""
    mask = np.zeros(np.broadcast(x, y).shape, bool)
    for x0, y0, x1, y1, half in entry.get("maskBand", []):
        dx, dy = x1 - x0, y1 - y0
        along = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1)
        mask |= np.hypot(x - x0 - along * dx, y - y0 - along * dy) < half
    return mask


def fill_companions(entry, band, wcs):
    """A photo band with every companion replaced by this disc's own light."""
    rmax = max(np.hypot(cx, cy) + 2 * size * COMPANION_GROWTH for cx, cy, size in entry["maskDisc"])
    radius = (np.arange(600) + 0.5) / 600 * rmax
    angle = (np.arange(1440) + 0.5) * 2 * np.pi / 1440
    x, y = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
    px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    polar = ndimage.map_coordinates(band, np.array([py, px]), order=1, mode="nearest")
    hidden = companion_mask(entry, x, y)
    change = fill_masked(polar, hidden) - polar
    rows, columns = np.mgrid[0 : band.shape[0], 0 : band.shape[1]]
    x, y = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
    at = [np.hypot(x, y) / rmax * 600 - 0.5, np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * 1440 - 0.5]
    add = ndimage.map_coordinates(change, at, order=1, mode="grid-wrap")
    return np.where(np.hypot(x, y) < rmax, band + add, band)


# Source pixels over which the sky's noise and the disc's starlight level are read.
NOISE_SMOOTH, LEVEL_SMOOTH = 2.0, 20.0
# Starlight over that noise below which a dip says nothing about dust, and above which it is
# believed outright.
TRUST_FROM, TRUST_TO = 8.0, 30.0
# The photo's dips are clumpy young starlight as often as dust, so outside the sharp footprint
# only their large pattern (cells: rings, azimuths) modulates the ring level, by this share.
PATTERN, PATTERN_SHARE = (6, 14), 0.7
# Disc radii over which the dust past the last measured ring falls by e.
FADE_LENGTH = 0.2


def photo_trust(entry, folder):
    """Per cell, how far the wide photo's signal to noise lets a dip in it be believed."""
    image, covered = dust.deproject(entry, folder)
    image = dust.fill(image, covered)
    step = entry["discRadiusPx"] / dust.WORK
    x, y = dust.grid()
    sky = ndimage.gaussian_filter(image, NOISE_SMOOTH / step)[covered & (np.hypot(x, y) > 1.15)]
    noise = 1.4826 * np.median(np.abs(sky - np.median(sky)))
    level = ndimage.gaussian_filter(image[::4, ::4], LEVEL_SMOOTH / step / 4) - np.median(sky)
    share = np.clip((level / noise - TRUST_FROM) / (TRUST_TO - TRUST_FROM), 0, 1)
    radius = dust.R_MIN ** (1 - (np.arange(dust.RINGS) + 0.5) / dust.RINGS)
    angle = (np.arange(dust.AZ) + 0.5) * 2 * np.pi / dust.AZ
    at = [(np.outer(radius, np.sin(angle)) + 1) * dust.WORK / 4, (np.outer(radius, np.cos(angle)) + 1) * dust.WORK / 4]
    return ndimage.map_coordinates(share * share * (3 - 2 * share), at, order=1)


def smooth_dust(column, weight, radius):
    """Each ring's mean measured dust, fading beyond the last ring measured round enough of."""
    total = weight.sum(axis=1)
    mean = (column * weight).sum(axis=1) / np.maximum(total, 1e-6)
    good = total > 0.2 * column.shape[1]
    last = np.flatnonzero(good)[-1]
    mean = ndimage.gaussian_filter1d(np.where(good, mean, mean[last]), 8, mode="nearest")
    mean[last:] = mean[last]
    return mean * np.exp(-np.maximum(radius - radius[last], 0) / FADE_LENGTH)


def unmeasured_dust(sharp, weight, wide, trust, radius):
    """Dust outside the sharp footprint, where only a starlight photo is left: the footprint's
    ring level, carried outward, with the photo's arm-scale pattern where it can be believed."""
    soft = ndimage.gaussian_filter(wide, PATTERN, mode=("nearest", "wrap"))
    ratio = np.clip(soft / np.maximum(soft.mean(axis=1, keepdims=True), 1e-6), 0, 3)
    return smooth_dust(sharp, weight, radius)[:, None] * (1 + trust * PATTERN_SHARE * (ratio - 1))


# Cells (rings, azimuths) the g and r are pooled over, and the radius the pooling starts at.
COLOUR_POOL, COLOUR_FROM = (1.5, 4), (0.25, 0.45)


def pool_colour(path):
    """A dim cell's g-r is mostly sky noise, which reads blue on average: in the outer disc take
    it from the summed g and r of the neighbourhood."""
    with open(path) as handle:
        guide = json.load(handle)
    shape = (guide["rings"], guide["az"])
    read = lambda k: (guide[k + "Max"] * (np.array(guide[k]) / 255) ** 2).reshape(shape)
    total = read("old") + read("young")
    low, high = light.COLOUR_RANGE
    ratio = 10 ** (-0.4 * (low + (high - low) * np.array(guide["colour"]).reshape(shape) / 255))
    r = total / (1 + ratio)
    pooled = lambda a: ndimage.gaussian_filter(a, COLOUR_POOL, mode=("nearest", "wrap"))
    colour = -2.5 * np.log10(np.maximum(pooled(total - r), 1e-12) / np.maximum(pooled(r), 1e-12))
    radius = guide["rMin"] ** (1 - (np.arange(shape[0]) + 0.5) / shape[0])
    share = np.clip((radius - COLOUR_FROM[0]) / (COLOUR_FROM[1] - COLOUR_FROM[0]), 0, 1)[:, None]
    mixed = share * colour + (1 - share) * -2.5 * np.log10(ratio)
    guide["colour"] = np.round(255 * np.clip((mixed - low) / (high - low), 0, 1)).astype(int).ravel().tolist()
    with open(path, "w") as handle:
        json.dump(guide, handle)


def cutout_url(entry, pixscale, side):
    return (
        "https://www.legacysurvey.org/viewer/cutout.fits?"
        f"ra={entry['raDeg']}&dec={entry['decDeg']}&layer=ls-dr10&pixscale={pixscale:.4f}&size={side}&bands=grz"
    )


def fetch(entry, folder):
    """The row's files and the wide cutout. A row without an infrared mosaic names `r.fits`, the
    cutout's own r band."""
    os.makedirs(folder, exist_ok=True)
    scale = WIDE_R25 * entry["r25Arcsec"] / donor.SIDE
    wide = os.path.join(folder, "wide.fits")
    donor.download(cutout_url(entry, scale, donor.SIDE), wide)
    for spec in entry["files"]:
        path = os.path.join(folder, spec["name"])
        if "url" in spec:
            donor.download(spec["url"], path)
        else:
            with fits.open(wide, memmap=False) as hdus:
                fits.writeto(path, hdus[0].data[1], WCS(hdus[0].header).celestial.to_header(), overwrite=True)


def write_starless(entry, photo, path):
    """The light guide's photo: a star's cells would take their ring's median, a dark square on an
    arm, so stars are filled from around them here, and companions from the disc."""
    pixels, wcs = donor.star_pixels(entry, photo)
    with fits.open(photo, memmap=False) as hdus:
        for band in hdus[0].data[:2]:
            band[...] = dust.fill(np.nan_to_num(band), np.isfinite(band) & ~pixels)
            if entry["maskDisc"]:
                band[...] = fill_companions(entry, band, wcs)
        hdus[0].writeto(path, overwrite=True)


def main(seed_path, work, galaxy, sharp_dir, sharp_arcsec):
    with open(EXTENTS) as handle:
        full = next(e for e in json.load(handle) if e["id"] == galaxy)["fullRadiusArcsec"]
    with open(seed_path) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == galaxy)
    entry["discRadiusPx"] = round(full / entry["pixelScaleArcsec"])
    folder = os.path.join(work, galaxy)
    out = os.path.join(folder, "derived")
    os.makedirs(out, exist_ok=True)
    fetch(entry, folder)
    shutil.copyfile(os.path.join(folder, "wide.fits"), os.path.join(folder, "gr.fits"))
    dust.foreground_mask = donor.star_mask

    column, covered, flags, _ = dust.extract(entry, folder)
    wide, seen, _, _ = dust.to_polar(column, covered, flags, False)
    optical = entry["method"] == "optical-attenuation"
    trust = photo_trust(entry, folder) if optical else np.ones(wide.shape, np.float32)
    shape = wide.shape
    ring_radius = dust.R_MIN ** (1 - (np.arange(shape[0]) + 0.5) / shape[0])
    angle = (np.arange(shape[1]) + 0.5) * 2 * np.pi / shape[1]
    cell_x, cell_y = np.outer(ring_radius, np.cos(angle)), np.outer(ring_radius, np.sin(angle))
    if "maskBand" in entry:
        wide = dust.fill(wide, ~band_mask(entry, cell_x, cell_y))

    with open(os.path.join(sharp_dir, "column.json")) as handle:
        grid = json.load(handle)
    sharp = np.fromfile(os.path.join(sharp_dir, "column.f32"), np.float32).reshape(shape)
    measured = np.fromfile(os.path.join(sharp_dir, "coverage.u8"), np.uint8).reshape(shape) > 0
    # Rings are even in ln radius, so a change of unit radius is a shift in rings.
    radius = grid["rMin"] ** (1 - (np.arange(shape[0]) + 0.5) / shape[0])
    in_sharp = radius * full / float(sharp_arcsec)
    ring = shape[0] * (1 - np.log(in_sharp) / np.log(grid["rMin"])) - 0.5
    rows = np.broadcast_to(ring[:, None], shape)
    columns = np.broadcast_to(np.arange(shape[1])[None, :], shape)
    at = lambda values, order: ndimage.map_coordinates(values, [rows, columns], order=order, mode="nearest")
    sharp_here = at(sharp, 1)
    have = (at(measured.astype(np.float32), 1) > 0.99) & (in_sharp[:, None] < 1)

    both = have & (seen > 0) & (in_sharp[:, None] > 0.2) & (in_sharp[:, None] < 0.9)
    gain = float(np.median(sharp_here[both]) / np.median(wide[both]))
    t = np.clip((1 - in_sharp[:, None]) / HANDOVER, 0, 1)
    # A footprint's own outline is no circle: feather it from inside as well.
    inside = ndimage.gaussian_filter(have.astype(np.float32), FEATHER, mode=("nearest", "wrap"))
    soft = np.minimum(t * t * (3 - 2 * t), np.clip(2 * inside - 1, 0, 1))
    weight = np.where(have, np.where(seen > 0, soft, 1.0), 0.0)
    scaled = gain * wide
    if optical:
        scaled = unmeasured_dust(sharp_here, weight, dust.fill(wide, seen > 0), trust, radius)
    merged = (weight * sharp_here + (1 - weight) * scaled).astype(np.float32)
    mask = (have | (seen > 0) | optical).astype(np.uint8)
    source = np.where(have & (weight >= 0.5), SHARP, np.where((seen > 0) & (trust >= 0.5), WIDE, NONE)).astype(np.uint8)

    # A masked star's cell is made up from its neighbours; `source` still says nothing saw it.
    merged = dust.fill(merged, mask > 0)
    mask[merged > 0] = 1
    hidden = companion_mask(entry, cell_x, cell_y)
    merged = fill_masked(merged, hidden)
    mask[hidden] = 1

    merged.tofile(os.path.join(out, "column.f32"))
    mask.tofile(os.path.join(out, "coverage.u8"))
    source.tofile(os.path.join(out, "source.u8"))
    with open(os.path.join(out, "column.json"), "w") as handle:
        json.dump({"az": dust.AZ, "rings": dust.RINGS, "rMin": dust.R_MIN, "rMax": dust.R_MAX}, handle)
    shares = {name: round(float((source == code).mean()), 3) for name, code in (("sharp", SHARP), ("wide", WIDE), ("none", NONE))}
    print(galaxy, "gain", round(gain, 3), "cells", shares)

    seed = os.path.join(folder, "seed.json")
    # The light is read from `starless.fits` (`light.foreground` then spares the inner disc).
    entry["starless"] = True
    with open(seed, "w") as handle:
        json.dump([entry], handle)
    light.STEP_LIMIT = float("inf") if "stepSeen" in entry else light.STEP_LIMIT
    # The light has a finer guide than the dust (the dust net is trained on 64 rings), from a
    # cutout that holds only the disc.
    photo = os.path.join(folder, "light.fits")
    donor.download(cutout_url(entry, LIGHT_SPAN * full / LIGHT_SIDE, LIGHT_SIDE), photo)
    light.RINGS, light.AZ = LIGHT_GRID
    write_starless(entry, photo, os.path.join(out, "starless.fits"))
    dust.foreground_mask = lambda _entry, _folder, size: np.zeros(size, bool)
    light.main(seed, work, galaxy, os.path.join(out, "starless.fits"))
    pool_colour(os.path.join(out, "light.json"))
    with open(os.path.join(out, "light.json")) as handle:
        pooled = json.load(handle)
    source = {"kind": "measured", "from": "Legacy Surveys g,r cutout to the full extent"}
    light.write_photo_light(os.path.join(folder, "measured"), pooled, {"radius": 1, "beyond": "fades"}, source)


if __name__ == "__main__":
    main(*sys.argv[1:6])
