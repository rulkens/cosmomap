#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
buildInfraredGalaxy.py: a galaxy no optical survey shows whole. Dust is the seed's mid-infrared
picture less starlight (extractGalaxyDust.py). The g,r the light route reads is made up from the
3.4 um old stars and the ultraviolet young ones, at the seed's two measured colours. Then as
buildSurveyGalaxy.py. Writes <work>/<id>/derived/.
Usage: uv run --script buildInfraredGalaxy.py <work> <dustDir> <rawDir> <s4gFeatures.tsv> <id>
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
sys.path[:0] = [HERE, os.path.dirname(HERE)]
import extractGalaxyDust as dust  # noqa: E402
import extractGalaxyLight as light  # noqa: E402
import buildSurveyGalaxy as survey  # noqa: E402

SEED = "data/seeds/galaxy_dust.seed.json"
# A Gaia star's radius, arcsec: never under the beam of the coarsest picture (WISE W3, 6").
BEAM = 9.0


def star_pixels(entry, path, wcs, shape):
    mask = np.zeros(shape, bool)
    scale = entry["pixelScaleArcsec"]
    for ra, dec, gmag in dust.real_stars(path):
        px, py = wcs.world_to_pixel_values(ra, dec)
        if np.hypot(*dust.sky_to_disc(entry, ra, dec)) * entry["discRadiusPx"] * scale < 60:
            continue
        r = max(min(1.8 * 10 ** ((19 - gmag) / 7), 60.0), BEAM) / scale
        x0, x1 = int(max(px - r, 0)), int(min(px + r + 2, shape[1]))
        y0, y1 = int(max(py - r, 0)), int(min(py + r + 2, shape[0]))
        if x0 < x1 and y0 < y1:
            yy, xx = np.mgrid[y0:y1, x0:x1]
            mask[y0:y1, x0:x1] |= (xx - px) ** 2 + (yy - py) ** 2 <= r * r
    return mask


def clean(entry, raw, name, stars):
    """A picture with foreground stars and companions filled from round about, and its sky taken off."""
    with fits.open(os.path.join(raw, name), memmap=False) as hdus:
        image = hdus[0].data.astype(np.float32)
        header = hdus[0].header
    wcs = WCS(header).celestial
    bad = ~np.isfinite(image) | stars
    rows, columns = np.mgrid[0 : image.shape[0], 0 : image.shape[1]]
    ra, dec = wcs.pixel_to_world_values(columns, rows)
    for at_ra, at_dec, radius in entry["companions"]:
        bad |= np.hypot((ra - at_ra) * np.cos(np.radians(at_dec)), dec - at_dec) * 3600 < radius
    image = dust.fill(np.nan_to_num(image), ~bad)
    u, v = dust.sky_to_disc(entry, ra, dec)
    return survey.take_sky(image, u, v, 1.0), header, wcs


def build(work, dust_dir, raw_dir, features, galaxy):
    with open(SEED) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == galaxy)
    raw = os.path.join(raw_dir, galaxy)
    folder = os.path.join(work, galaxy)
    derived = os.path.join(folder, "derived")
    os.makedirs(derived, exist_ok=True)
    name = {f["role"]: f["name"] for f in entry["files"]}
    with fits.open(os.path.join(raw, name["starlight"]), memmap=False) as hdus:
        wcs, shape = WCS(hdus[0].header).celestial, hdus[0].data.shape
    stars = star_pixels(entry, os.path.join(raw, name["stars"]), wcs, shape)

    pictures = {}
    for role in ("image", "starlight", "young"):
        pictures[role], header, _ = clean(entry, raw, name[role], stars)
        fits.writeto(os.path.join(folder, name[role]), pictures[role], header, overwrite=True)

    # The extractor's own run for the column, stars already gone.
    column_seed = {**entry, "files": [f for f in entry["files"] if f["role"] in ("image", "starlight")]}
    with open(os.path.join(work, "column.seed.json"), "w") as handle:
        json.dump([column_seed], handle)
    sys.argv = ["", os.path.join(work, "column.seed.json"), work, galaxy]
    dust.main()

    old, ultraviolet = (np.maximum(pictures[r], 0) for r in ("starlight", "young"))
    rows, columns = np.mgrid[0 : shape[0], 0 : shape[1]]
    u, v = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
    disc = np.hypot(u, v) < 1
    # Old stars shine in the ultraviolet too: their share is read as the old colour is.
    lit = disc & (old > np.percentile(old[disc], 30))
    per_old = float(np.percentile(ultraviolet[lit] / old[lit], light.OLD_COLOUR))
    young = np.maximum(ultraviolet - per_old * old, 0)
    # g/r of the old stars, and what young light brings the whole disc to its published colour.
    old_ratio, total_ratio = (10 ** (-0.4 * entry[k]) for k in ("oldGr", "totalGr"))
    per_young = (total_ratio - old_ratio) * old[disc].sum() / young[disc].sum()
    cube = np.stack([old_ratio * old + per_young * young, old]).astype(np.float32)
    starless = os.path.join(derived, "starless.fits")
    fits.writeto(starless, cube, header, overwrite=True)

    with open(os.path.join(folder, "seed.json"), "w") as handle:
        json.dump([{**entry, "maskDisc": [], "files": [{"name": name["stars"], "role": "stars"}]}], handle)
    shutil.copy(os.path.join(raw, name["stars"]), folder)
    # The light here is before dust already, and knots in one band alone are the young stars.
    light.TAU_MEAN = 0.0
    light.artefacts = lambda bands: np.zeros(bands[0].shape, bool)
    survey.light_guide(work, dust_dir, features, galaxy, starless)

    shutil.copy(os.path.join(derived, "column.f32"), os.path.join(derived, "sharp.f32"))
    with open(os.path.join(derived, "survey.json"), "w") as handle:
        json.dump({"from": "WISE 3.4 um and GALEX NUV, at measured colours"}, handle)
    with open(os.path.join(derived, "sharp.json"), "w") as handle:
        json.dump({"meanAv": entry["meanAv"], "from": "published", "map": "WISE 12 um less starlight"}, handle)
    print(galaxy, "NUV of old stars", round(per_old, 4), "young g per NUV", round(float(per_young), 4), flush=True)


if __name__ == "__main__":
    build(*sys.argv[1:])
