#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
fitDustAmount.py: the dust amount the photo itself asks for. The red light is divided by the
renderer's transmission at each A_V of <transmitDir>/T-<av>.f32 (bench `transmit`); too little leaves
the lanes dark in it, too much burns them in bright. Where its fine structure stops correlating
with the dust column is the amount. Writes <galaxyDustDir>/<id>/derived/sharp.json {meanAv, from, curve}; with no crossing the amount
is the type's.
Usage: uv run --script fitDustAmount.py <extentDir> <galaxyDustDir> <transmitDir> <id>
"""

import glob
import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(HERE)
sys.path[:0] = [TOOLS, os.path.join(TOOLS, "donors")]
import extractGalaxyDust as dust  # noqa: E402
import extractGalaxyLight as light  # noqa: E402

SIDE = 1400
# Scales the correlation is read at, pc, and the radii (of the disc) where the dust is.
BAND_PC, RADII = (50, 250), (0.08, 0.7)
# A spiral's `GENERATED_DUST_AV` (generatedDustAv.constants.ts).
TYPICAL_AV = 0.45


def sample_polar(values, x, y, r_min):
    rings, az = values.shape
    ring = rings * (1 - np.log(np.maximum(np.hypot(x, y), r_min)) / np.log(r_min)) - 0.5
    turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * az - 0.5
    return ndimage.map_coordinates(values, [np.clip(ring, 0, rings - 1), turn], order=1, mode="grid-wrap")


def main(extent, dust_dir, transmit, galaxy):
    cut = os.path.join(extent, galaxy)
    with open(os.path.join(cut, "seed.json")) as handle:
        entry = json.load(handle)[0]
    path = os.path.join(cut, "derived", "starless.fits")
    cube = fits.getdata(path, memmap=False).astype(np.float32)[:2]
    wcs = WCS(fits.getheader(path)).celestial
    bad = light.artefacts(cube) | light.red_sources(cube)
    red = dust.fill(np.nan_to_num(cube[1]), ~bad)

    side = (np.arange(SIDE) + 0.5) * 2 / SIDE - 1
    x, y = np.meshgrid(side, side)
    radius = np.hypot(x, y)
    px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    at = np.array([py, px], np.float32)
    red = np.maximum(ndimage.map_coordinates(red, at, order=1), 0)
    column = np.fromfile(os.path.join(dust_dir, galaxy, "derived", "sharp.f32"), np.float32).reshape(512, 1536)
    column = sample_polar(column, x, y, dust.R_MIN)

    arcsec = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    radius_pc = np.radians(arcsec / 3600) * entry["distanceMpc"] * 1e6
    fine, coarse = (scale / (2 * radius_pc / SIDE) for scale in BAND_PC)
    band = lambda a: ndimage.gaussian_filter(a, fine) - ndimage.gaussian_filter(a, coarse)
    floor = 0.02 * np.median(red[radius < 0.5])
    inside = (radius > RADII[0]) & (radius < RADII[1])
    annulus = np.digitize(radius, np.linspace(*RADII, 13))[inside]

    def within_rings(a):
        v = a[inside]
        mean = np.bincount(annulus, v) / np.maximum(np.bincount(annulus), 1)
        v = v - mean[annulus]
        # Stars and young knots are outliers beside the lanes.
        limit = 3 * 1.4826 * np.median(np.abs(v))
        return np.clip(v, -limit, limit)

    lanes = within_rings(band(np.log(column + 0.3)))

    def correlation(t):
        seen = within_rings(band(np.log(red / t + floor)))
        return float((seen * lanes).sum() / np.sqrt((seen**2).sum() * (lanes**2).sum()))

    tables = {0.0: np.ones((384, 768), np.float32)}
    for name in glob.glob(os.path.join(transmit, "T-*.f32")):
        av = float(os.path.basename(name)[2:-4])
        tables[av] = np.fromfile(name, np.float32).reshape(2, 384, 768)[1]
    avs = sorted(tables)
    curve = [[av, round(correlation(sample_polar(tables[av], x, y, 0.02)), 4)] for av in avs]
    crossing = None
    for (a, ca), (b, cb) in zip(curve, curve[1:]):
        if ca < 0 <= cb:
            crossing = round(a + (b - a) * -ca / (cb - ca), 3)
            break
    found = {"meanAv": TYPICAL_AV, "from": "typical"} if crossing is None else {"meanAv": crossing, "from": "photo"}
    with open(os.path.join(dust_dir, galaxy, "derived", "sharp.json"), "w") as handle:
        json.dump(dict(found, curve=curve), handle)
    print(galaxy, "crossing", crossing, " ".join(f"{a}:{c:+.3f}" for a, c in curve), flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
