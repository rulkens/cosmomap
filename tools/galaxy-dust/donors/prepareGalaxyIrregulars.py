#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
prepareGalaxyIrregulars.py: the irregular library, the starlight of measured irregulars as square
light guides in the plane of the sky, from Legacy Surveys g,r cutouts (CC BY 4.0).
Usage: uv run --script tools/galaxy-dust/donors/prepareGalaxyIrregulars.py <workDir>
"""

import gzip
import json
import os
import sys

import numpy as np
from astropy.io import fits
from scipy import ndimage

sys.path[:0] = [os.path.dirname(__file__), os.path.join(os.path.dirname(__file__), "..")]
import extractGalaxyDust as dust
import extractGalaxyLight as light
import prepareGalaxyDonor as donor

OUT = os.path.join(os.path.dirname(__file__), "../../galaxy-renderer/src/data/galaxyIrregulars.bin")
CREDIT = "Legacy Surveys DR9/DR10 / D. Lang (Perimeter Institute), CC BY 4.0."
# id, ra, dec (deg), disc radius (arcsec), distance (Mpc), cutout layer
IRREGULARS = [
    ("ngc4449", 187.046, 44.0937, 230, 4.0, "ls-dr9"),
    ("ngc1427a", 55.0385, -35.6244, 95, 19, "ls-dr10"),
    ("ngc3738", 173.9509, 54.5236, 100, 5.2, "ls-dr9"),
    ("ngc2366", 112.2229, 69.2053, 240, 3.3, "ls-dr9"),
    ("ngc5253", 204.9832, -31.6401, 170, 3.3, "ls-dr10"),
    ("ic2574", 157.0978, 68.4121, 420, 3.9, "ls-dr9"),
    ("ngc1705", 73.5565, -53.3611, 85, 5.1, "ls-dr10"),
    ("ngc7292", 337.1055, 30.2914, 75, 13, "ls-dr10"),
]
PIXEL_ARCSEC = 0.5
# Stricter than a spiral's: a blue knot taken for a star would take the galaxy with it.
STAR_SIGMA, STAR_COLOUR = 20, 0.7
# Disc radii the light fades to nothing across, so no square or circle shows its edge.
FADE = (0.65, 0.95)
# A spot this many times its surroundings (cells across), redder than any of an irregular's own
# knots or out where the galaxy has under this share of its peak, is a star or a far galaxy.
SPOT_OVER, SPOT_WIDTH, SPOT_RED, SPOT_OUTSIDE = 2, 25, 0.9, 0.04
# Seen by eye on the guide: (x, y, radius) in disc radii of what no rule above tells from a knot.
BY_EYE = {"ngc1427a": [(0.36, 0.62, 0.09), (0.12, 0.75, 0.06)]}


def faded(guide):
    """Both planes less the sky left round the galaxy, faded out before the disc's edge."""
    side = (np.arange(guide["az"]) + 0.5) * 2 / guide["az"] - 1
    radius = np.hypot(*np.meshgrid(side, side)).ravel()
    t = np.clip((radius - FADE[0]) / (FADE[1] - FADE[0]), 0, 1)
    window = 1 - t * t * (3 - 2 * t)
    for plane in ("young", "old"):
        values = (np.array(guide[plane]) / 255) ** 2
        sky = np.median(values[(radius > 0.85) & (radius < 1)])
        values = np.maximum(values - sky, 0) * window
        guide[plane] = np.round(255 * np.sqrt(values)).astype(int).tolist()
    return guide


def unstarred(guide):
    """What the star mask leaves: each such spot takes its surroundings' light and colour."""
    n = guide["az"]
    planes = {k: (np.array(guide[k]).reshape(n, n) / 255) ** 2 for k in ("young", "old")}
    colour = np.array(guide["colour"]).reshape(n, n)
    total = sum(planes[k] * guide[k + "Max"] for k in planes)
    base = ndimage.median_filter(total, SPOT_WIDTH)
    peak = np.percentile(total, 99.5)
    spots, _ = ndimage.label(total > SPOT_OVER * base + 0.005 * peak)
    index = np.arange(1, spots.max() + 1)
    gr = ndimage.mean(colour / 255 * 1.6 - 0.2, spots, index)
    around = ndimage.maximum(ndimage.uniform_filter(base, SPOT_WIDTH), spots, index)
    drop = index[(gr > SPOT_RED) | (around < SPOT_OUTSIDE * peak)]
    mask = ndimage.binary_dilation(np.isin(spots, drop), iterations=2)
    side = (np.arange(n) + 0.5) * 2 / n - 1
    for x, y, radius in BY_EYE.get(guide["id"], []):
        mask |= np.hypot(*np.meshgrid(side - x, side - y)) < radius
    for name, values in planes.items():
        values = np.where(mask, ndimage.median_filter(values, SPOT_WIDTH), values)
        guide[name] = np.round(255 * np.sqrt(values)).astype(int).ravel().tolist()
    colour = np.where(mask, ndimage.median_filter(colour, SPOT_WIDTH), colour)
    guide["colour"] = colour.astype(int).ravel().tolist()
    return guide


def main(work):
    seed = [
        dict(id=i, raDeg=ra, decDeg=dec, discRadiusPx=r / PIXEL_ARCSEC, distanceMpc=d,
             pixelScaleArcsec=PIXEL_ARCSEC, cutoutLayer=layer, inclinationDeg=0, positionAngleDeg=0,
             skyPlane=True, files=[], maskDisc=[], method="optical", type="irregular")
        for i, ra, dec, r, d, layer in IRREGULARS
    ]
    os.makedirs(work, exist_ok=True)
    with open(os.path.join(work, "seed.json"), "w") as handle:
        json.dump(seed, handle)
    donor.STAR_SIGMA, donor.STAR_COLOUR = STAR_SIGMA, STAR_COLOUR
    # Stars are painted out of the cutout itself, so no cell is lost to the extractor's mask.
    dust.foreground_mask = lambda entry, folder, shape: np.zeros(shape, bool)
    # The step check also fires on bleed trails; these cutouts have been looked at.
    light.STEP_LIMIT = float("inf")
    guides = []
    for entry in seed:
        derived = os.path.join(work, entry["id"], "derived")
        os.makedirs(derived, exist_ok=True)
        cutout = os.path.join(work, entry["id"], "gr.fits")
        donor.download(donor.cutout_url(entry), cutout)
        # No dust map: an irregular's dust is drawn by its described disc.
        with open(os.path.join(derived, "column.json"), "w") as handle:
            json.dump({"az": light.AZ, "rings": light.RINGS, "rMin": 0.02, "rMax": 1}, handle)
        np.zeros((light.RINGS, light.AZ), np.float32).tofile(os.path.join(derived, "column.f32"))
        np.ones((light.RINGS, light.AZ), np.uint8).tofile(os.path.join(derived, "coverage.u8"))
        clean = os.path.join(work, entry["id"], "clean.fits")
        with fits.open(cutout) as hdus:
            stars, _ = donor.star_pixels(entry, cutout)
            for band in range(2):
                hdus[0].data[band] = dust.fill(np.nan_to_num(hdus[0].data[band].astype(np.float32)), ~stars)
            hdus.writeto(clean, overwrite=True)
        light.main(os.path.join(work, "seed.json"), work, entry["id"], clean, "square")
        with open(os.path.join(derived, "light.json")) as handle:
            guides.append({"id": entry["id"], **unstarred(faded(json.load(handle)))})
    packed = json.dumps({"credit": CREDIT, "irregulars": guides}, separators=(",", ":")).encode()
    with open(OUT, "wb") as handle:
        handle.write(gzip.compress(packed, 9, mtime=0))
    print(len(guides), "irregulars,", os.path.getsize(OUT) // 1000, "KB")


if __name__ == "__main__":
    main(*sys.argv[1:2])
