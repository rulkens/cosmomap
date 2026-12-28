#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
chooseSource.py: each galaxy's survey by test. Every candidate's small g,r cutout is put on the
Gaia stars' zero point and scored against the published g and g-r, its sky and its centre.
Writes <work>/<id>/measured/source.json, which fetchCutout reads.
Usage: uv run --script tools/galaxy-dust/photoRebuild/chooseSource.py <jobs.json> <work> <id>...
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
from extractGalaxyLight import step_score  # noqa: E402
from fetchCutout import SPAN, SURVEYS, fetch_cutout, gaia_stars  # noqa: E402

SEED = "data/seeds/galaxy_magnitudes.seed.json"
# Pixels across a scored cutout.
SIDE = 700
# A sky that steps this hard, or a disc this much unseen, is no picture.
STEP_REJECT, HOLE_REJECT = 50, 0.02
# And one that scores past this is further from the published galaxy than any rebuild is worth.
SCORE_REJECT = 2.5


def published(galaxy):
    """(g, g-r) from the published total B and B-V (Jester et al. 2005, stars)."""
    with open(SEED) as handle:
        row = next(row for row in json.load(handle) if row["id"] == galaxy)
    b, bv = row["magnitude"], row.get("bv")
    # Without a published B-V the colour is not scored, and a disc's usual one places g.
    return b - 0.44 * (0.65 if bv is None else bv) - 0.12, None if bv is None else 1.02 * bv - 0.22


def star_magnitudes(star):
    """A star's (g, r) from Gaia's G and BP-RP (Gaia DR3 documentation, table 5.7)."""
    g_mag, colour = star["g"], star["bprp"]
    to_g = 0.2199 - 0.6365 * colour - 0.1548 * colour**2 + 0.0064 * colour**3
    to_r = -0.09837 + 0.08592 * colour + 0.1907 * colour**2 - 0.1701 * colour**3 + 0.02263 * colour**4
    return g_mag - to_g, g_mag - to_r


def zero_points(cube, wcs, stars, radius):
    """Per band, the pixel sum that one nanomaggy makes, and how many stars say so."""
    size = cube.shape[1]
    reach = np.arange(-8, 9)
    dx, dy = np.meshgrid(reach, reach)
    ring = np.hypot(dx, dy)
    found = [[], []]
    for star in stars:
        if not (13.5 < star["g"] < 18.5 and 0.3 < star["bprp"] < 2.5) or radius(star) < 1.3:
            continue
        x, y = wcs.world_to_pixel_values(star["ra"], star["dec"])
        column, row = int(round(float(x))), int(round(float(y)))
        if not (8 <= column < size - 8 and 8 <= row < size - 8):
            continue
        for band, magnitude in enumerate(star_magnitudes(star)):
            stamp = cube[band, row - 8 : row + 9, column - 8 : column + 9]
            flux = float((stamp - np.median(stamp[ring > 6]))[ring <= 4].sum())
            if flux > 0:
                found[band].append(flux / 10 ** ((22.5 - magnitude) / 2.5))
    return [float(np.median(f)) if len(f) >= 5 else None for f in found], min(map(len, found))


def score(job, path, stars):
    """What one survey's cutout holds of the galaxy. Lower `score` is better."""
    with fits.open(path, memmap=False) as hdus:
        cube = hdus[0].data.astype(np.float32)[:2]
        wcs = WCS(hdus[0].header).celestial
    size = cube.shape[1]
    pixel = SPAN * job["radiusArcsec"] / size
    at = (np.arange(size) - (size - 1) / 2) * pixel
    east, north = -at[None, :] * np.ones((size, 1)), at[:, None] * np.ones((1, size))
    pa, q = np.radians(job["paDeg"] or 0), max(job["axisRatio"], 0.3)
    ellipse = np.hypot(
        east * np.sin(pa) + north * np.cos(pa), (east * np.cos(pa) - north * np.sin(pa)) / q
    ) / job["radiusArcsec"]

    def star_radius(star):
        e = (star["ra"] - job["raDeg"]) * np.cos(np.radians(job["decDeg"])) * 3600
        n = (star["dec"] - job["decDeg"]) * 3600
        return np.hypot(e * np.sin(pa) + n * np.cos(pa), (e * np.cos(pa) - n * np.sin(pa)) / q) / job["radiusArcsec"]

    disc = ellipse <= 1
    unseen = ~np.isfinite(cube).all(0) | (cube == 0).all(0)
    hole = float(unseen[disc].mean())
    zero, count = zero_points(np.nan_to_num(cube), wcs, stars, star_radius)
    if None in zero:
        return {"rejected": f"no zero point ({count} stars)", "score": 99.0}

    # Foreground stars (a measured parallax or motion) are blanked before anything is summed.
    masked = np.zeros((size, size), bool)
    rows, columns = np.ogrid[:size, :size]
    for star in stars:
        if not star["foreground"]:
            continue
        x, y = wcs.world_to_pixel_values(star["ra"], star["dec"])
        reach = float(np.clip(9 * 10 ** (-0.12 * (star["g"] - 12)), 1.5, 14))
        if -reach < x < size + reach and -reach < y < size + reach:
            masked |= (columns - x) ** 2 + (rows - y) ** 2 < reach**2

    edges = np.r_[0, np.linspace(0.04, 2.2, 45)]
    middle = (edges[:-1] + edges[1:]) / 2
    index = np.digitize(ellipse, edges[1:-1])
    total, profiles, skies = [], [], []
    for band in range(2):
        image = np.nan_to_num(cube[band]) / zero[band]
        sky = float(np.median(image[(ellipse > 1.7) & (ellipse < 2.2) & ~masked]))
        image = image - sky
        profile = ndimage.median(np.where(masked, np.nan, image), np.where(masked, -1, index), np.arange(len(middle)))
        profile = np.nan_to_num(profile)
        filled = np.where(masked | unseen, profile[index], image)
        total.append(float(filled[disc].sum()))
        profiles.append(profile)
        skies.append(sky)
    if min(total) <= 0:
        return {"rejected": "the disc sums to nothing over its sky", "score": 99.0}
    g, r = (22.5 - 2.5 * np.log10(t) for t in total)

    profile = profiles[1]
    level = max(float(np.interp(0.8, middle, profile)), 1e-12)
    dip = float(np.clip(-profile[middle > 0.8].min() / level, 0, 2))
    # A burnt or blanked centre: flat at its top, or dimmer than the ring round it.
    core = ellipse < 0.03
    values = np.nan_to_num(cube[1][core])
    burnt = float((values >= 0.995 * values.max()).mean()) > 0.3 or float(np.median(values)) / zero[1] - skies[1] < float(
        np.interp(0.1, middle, profile)
    )
    step = max(step_score(np.nan_to_num(band)) for band in cube)
    outside = (ellipse > 1.7) & ~masked
    blocks = ndimage.median_filter(np.nan_to_num(cube[1]) / zero[1], 9)[outside]
    wobble = float(np.subtract(*np.percentile(blocks, [84, 16])) / 2 / level)

    g_known, colour_known = published(job["id"])
    result = {
        "g": round(float(g), 3),
        "gr": round(float(g - r), 3),
        "gPublished": round(g_known, 3),
        "grPublished": None if colour_known is None else round(colour_known, 3),
        "dip": round(dip, 3),
        "burntCentre": bool(burnt),
        "step": round(step, 1),
        "skyWobble": round(wobble, 3),
        "unseen": round(hole, 4),
        "zeroStars": count,
        # Pixel sum per nanomaggy at SIDE pixels across; the surveys keep surface brightness.
        "zero": [float(z) for z in zero],
    }
    result["score"] = round(abs(g - g_known) + (0 if colour_known is None else 2 * abs(g - r - colour_known)) + dip + min(wobble, 1) + 0.5 * burnt, 3)
    if result["score"] > SCORE_REJECT:
        result["rejected"] = "far from the published light and colour"
    if step > STEP_REJECT:
        result["rejected"] = "a step in the sky"
    if hole > HOLE_REJECT:
        result["rejected"] = "part of the disc is not imaged"
    return result


def main(jobs_path, work, *ids):
    with open(jobs_path) as handle:
        jobs = {job["id"]: job for job in json.load(handle)}
    for galaxy in ids:
        job, folder = jobs[galaxy], os.path.join(work, galaxy)
        os.makedirs(os.path.join(folder, "measured"), exist_ok=True)
        stars = gaia_stars(job, folder, 2.2 * job["radiusArcsec"])
        scores = {}
        for survey in SURVEYS:
            try:
                path = fetch_cutout(job, os.path.join(folder, "scored"), survey, SIDE)
                scores[survey] = score(job, path, stars)
                os.remove(path)
            except (OSError, ValueError) as error:
                scores[survey] = {"rejected": f"no cutout: {error}"[:120], "score": 99.0}
            print(galaxy, survey, json.dumps(scores[survey]), flush=True)
        usable = [s for s in scores if "rejected" not in scores[s]]
        if not usable:
            sys.exit(f"{galaxy}: no survey has a usable cutout")
        best = min(usable, key=lambda s: scores[s]["score"])
        with open(os.path.join(folder, "measured", "source.json"), "w") as handle:
            json.dump({"survey": best, "side": SIDE, "scores": scores}, handle, indent=1)
        print(galaxy, "->", best, flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
