#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
halphaFromF658n.py: the H-alpha map of a galaxy PHANGS-MUSE did not observe, from HST narrowband
less its continuum, in the format of extractGalaxyHii.py's. Observed light, [N II] included.
Writes <galaxyDustDir>/<id>/derived/{halpha.f32, halpha.json}.
Usage: uv run --script halphaFromF658n.py <galaxyDustDir> <id> <b.fits> <i.fits> <f658n.fits>
"""

import json
import os
import sys

import numpy as np

import extractGalaxyDust as dust
import extractGalaxyYoung as young

# The median A_V of the HII regions across the PHANGS galaxies measured for dust, for a galaxy
# with no catalogue of its own.
HII_AV = 0.85
SEED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data", "seeds", "galaxy_dust.seed.json")


def main(dust_dir, i, *images):
    entry = next(e for e in json.load(open(SEED)) if e["id"] == i)
    folder = os.path.join(dust_dir, i)
    radius = dust.R_MIN ** (1 - (np.arange(dust.RINGS) + 0.5) / dust.RINGS)
    angle = (np.arange(dust.AZ) + 0.5) * 2 * np.pi / dust.AZ
    x, y = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
    (blue, red, line), cover = young.hst_bands(entry, images, x, y)
    stars = young.star_mask(entry, folder, *young.disc_axes(2048))
    # The continuum under the filter: the I band, at the old stars' ratio round each radius.
    continuum = young.old_ratio(line, red, cover & (red > 0), np.broadcast_to(radius[:, None], x.shape).astype(np.float32), 35)
    flux = np.maximum(line - continuum * red, 0)
    distance = entry["distanceMpc"]
    watts = young.F658N_WIDTH * 4 * np.pi * (distance * young.MPC_CM) ** 2 / young.LSUN
    # Flux per 0.2" cutout pixel to face-on Lsun/pc2.
    pixel_pc = distance * 1e6 / 206265 * 0.2
    surface = flux * watts / (pixel_pc**2 / np.cos(dust.map_inclination(entry)))
    at = [np.clip(((y + 1) * 1024), 0, 2047).astype(int), np.clip(((x + 1) * 1024), 0, 2047).astype(int)]
    surface[stars[at[0], at[1]] | ~cover] = 0
    derived = os.path.join(folder, "derived")
    os.makedirs(derived, exist_ok=True)
    surface.astype(np.float32).tofile(os.path.join(derived, "halpha.f32"))
    disc_pc = entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 206265 * distance * 1e6
    with open(os.path.join(derived, "halpha.json"), "w") as handle:
        json.dump(
            {
                "rings": dust.RINGS,
                "az": dust.AZ,
                "rMin": dust.R_MIN,
                "rMax": dust.R_MAX,
                "units": "Lsun/pc2, face-on, observed",
                "source": "hst-f658n",
                "resolutionPc": round(float(2 * pixel_pc)),
                "discRadiusPc": round(float(disc_pc)),
                "hiiAv": HII_AV,
            },
            handle,
            indent=2,
        )
    print(i, "H-alpha from F658N, seen share of disc", round(float(cover.mean()), 3))


if __name__ == "__main__":
    main(*sys.argv[1:])
