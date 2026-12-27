#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
measureFullExtent.py: how far a galaxy's arms and young light reach, from a wide g,r,z cutout.
In elliptical rings (the seed's geometry) it compares the g light of the brighter azimuths with
the sky's own scatter in blocks of the same size. Writes <dir>/extent-profile.json,
<dir>/measured/extent.json and a picture with the JWST footprint (cyan), R25 (yellow) and the full
radius (red) drawn.
Usage: uv run --script tools/galaxy-dust/fullExtent/measureFullExtent.py <seed.json> <id> <dir> [fullArcsec]
"""

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "donors"))
import extractGalaxyDust as dust  # noqa: E402
import prepareGalaxyDonor as donor  # noqa: E402

# Block side in cutout pixels, over which both the galaxy and the sky are averaged.
BLOCK = 7
# Ring width and the sky's inner and outer radius, in R25.
STEP, SKY = 0.1, (2.0, 2.6)
# The extent ends where the bright azimuths of a ring stand less than this many sky sigmas up.
SIGMAS = 8.0


def main(seed_path, galaxy, folder, override=None):
    with open(seed_path) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == galaxy)
    footprint = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    r25 = entry["r25Arcsec"]
    path = os.path.join(folder, "wide.fits")
    (g, r), wcs = donor.read_cutout(path)
    stars, _ = donor.star_pixels(entry, path)
    rows, columns = np.mgrid[0 : g.shape[0], 0 : g.shape[1]]
    # sky_to_disc counts in the seed's disc radius; rescale to R25.
    u, v = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
    radius = np.hypot(u, v) * footprint / r25
    good = ~stars & (g != 0)
    total = ndimage.uniform_filter(np.where(good, g, 0), BLOCK)
    share = ndimage.uniform_filter(good.astype(np.float32), BLOCK)
    blocks = total / np.maximum(share, 1e-6)
    pick = np.zeros(g.shape, bool)
    pick[BLOCK // 2 :: BLOCK, BLOCK // 2 :: BLOCK] = True
    pick &= share > 0.6
    far = blocks[pick & (radius > SKY[0]) & (radius < SKY[1])]
    sky = float(np.median(far))
    # From the lower half only: the upper holds faint sources.
    sigma = float(sky - np.percentile(far, 16))
    profile = []
    for inner in np.arange(0.3, SKY[0], STEP):
        cells = blocks[pick & (radius >= inner) & (radius < inner + STEP)] - sky
        if cells.size:
            profile.append(
                {
                    "r25": round(float(inner + STEP / 2), 2),
                    "median": round(float(np.median(cells) / sigma), 1),
                    "bright": round(float(np.percentile(cells, 90) / sigma), 1),
                }
            )
    reach = next((ring["r25"] for ring in profile if ring["bright"] < SIGMAS), SKY[0])
    full = float(override) if override else reach * r25
    with open(os.path.join(folder, "extent-profile.json"), "w") as handle:
        json.dump({"sigma": sigma, "sky": sky, "autoArcsec": round(reach * r25), "rings": profile}, handle)
    how = "checked by eye" if override else "by the ring profile"
    radius_kpc = {
        "value": round(full / 206265 * entry["distanceMpc"] * 1000, 1),
        "unit": "kpc",
        "source": {"kind": "measured", "from": f"young light ends at {full:.0f} arcsec, {how}"},
    }
    os.makedirs(os.path.join(folder, "measured"), exist_ok=True)
    with open(os.path.join(folder, "measured", "extent.json"), "w") as handle:
        json.dump({"radiusKpc": radius_kpc}, handle)

    top = np.percentile(r[good], 99.5)
    stretch = lambda band: (255 * np.clip(np.arcsinh(30 * np.clip(band / top, 0, None)) / np.arcsinh(30), 0, 1)).astype(np.uint8)
    picture = Image.fromarray(np.dstack([stretch(r), stretch((r + g) / 2), stretch(g)])[::-1])
    draw = ImageDraw.Draw(picture)
    height = g.shape[0]
    for arcsec, colour in ((footprint, (0, 220, 255)), (r25, (255, 220, 0)), (full, (255, 60, 60))):
        angle = np.linspace(0, 2 * np.pi, 400)
        x, y = arcsec / footprint * np.cos(angle), arcsec / footprint * np.sin(angle)
        px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
        draw.line([(float(a), height - 1 - float(b)) for a, b in zip(px, py)], fill=colour, width=2)
    draw.text((8, 8), f"{galaxy}  footprint {footprint:.0f}\"  R25 {r25}\"  full {full:.0f}\"", fill=(255, 255, 255))
    picture.save(os.path.join(folder, "extent.png"))
    print(galaxy, "auto full", round(reach * r25), "arcsec =", round(reach, 2), "R25; footprint", round(footprint))


if __name__ == "__main__":
    main(*sys.argv[1:])
