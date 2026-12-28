#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""
measurePhotoExtent.py: how far a galaxy reaches in a processed photo, and where the frame cuts it.
In elliptical rings of the given disc it compares the bright azimuths with the sky's scatter.
Usage: uv run --script tools/galaxy-dust/fullExtent/measurePhotoExtent.py <job.json>
job: {photo, centerPx: [x, y], radiusPx, paDeg, axisRatio}. The last line printed is
{fullRadiusPx, cut, seenByRing: [[radius in disc radii, share of the ring inside the frame]]}.
"""

import json
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

# Block side as a share of the disc radius, and the ring width in disc radii.
BLOCK, STEP = 0.015, 0.1
# The galaxy ends where the bright azimuths stand less than this many sky sigmas up...
SIGMAS = 8.0
# ...or, on a background too smooth to say, this far up in linear light (1 = the photo's white).
FLOOR = 0.012
# Stars: compact light this much above its surroundings, as in extractPhotoGalaxy.py.
STAR_SIZE, STAR_EXCESS, STAR_FLOOR = 0.025, 0.8, 0.12


def main(job_path):
    with open(job_path) as handle:
        job = json.load(handle)
    light = ((np.asarray(Image.open(job["photo"]).convert("RGB"), np.float32) / 255) ** 2.2).mean(axis=2)
    (cx, cy), radius_px, q = job["centerPx"], job["radiusPx"], job["axisRatio"]
    pa = np.radians(job["paDeg"])
    rows, columns = np.mgrid[0 : light.shape[0], 0 : light.shape[1]]
    major = (columns - cx) * np.cos(pa) + (rows - cy) * np.sin(pa)
    minor = -(columns - cx) * np.sin(pa) + (rows - cy) * np.cos(pa)
    radius = np.hypot(major, minor / q) / radius_px
    base = ndimage.grey_opening(light, size=max(5, int(STAR_SIZE * radius_px) | 1))
    stars = (light - base > STAR_EXCESS * base) & (light - base > STAR_FLOOR) & (radius > 0.06)
    stars = ndimage.binary_dilation(stars, iterations=2)
    block = max(3, int(BLOCK * radius_px) | 1)
    share = ndimage.uniform_filter((~stars).astype(np.float32), block)
    blocks = ndimage.uniform_filter(np.where(stars, 0, light), block) / np.maximum(share, 1e-6)
    pick = np.zeros(light.shape, bool)
    pick[block // 2 :: block, block // 2 :: block] = True
    pick &= share > 0.6
    # The sky: the darkest fifth of the blocks outside the disc, or of all if the frame has none.
    outside = blocks[pick & (radius > 1.2)]
    pool = outside if outside.size > 100 else blocks[pick]
    dark = pool[pool <= np.percentile(pool, 20)]
    sky = float(np.median(dark))
    sigma = float(sky - np.percentile(dark, 16))

    reach, seen, cut, ended = None, [], False, False
    for inner in np.arange(0.0, 2.5, STEP):
        outer = inner + STEP
        # Share of the whole ellipse ring that the frame holds, counted on a larger canvas.
        angle = np.linspace(0, 2 * np.pi, 720, endpoint=False)
        r = (inner + outer) / 2 * radius_px
        x = cx + r * (np.cos(angle) * np.cos(pa) - q * np.sin(angle) * np.sin(pa))
        y = cy + r * (np.cos(angle) * np.sin(pa) + q * np.sin(angle) * np.cos(pa))
        inside = float(np.mean((x >= 0) & (x < light.shape[1]) & (y >= 0) & (y < light.shape[0])))
        seen.append([round(float(outer), 2), round(inside, 3)])
        cells = blocks[pick & (radius >= inner) & (radius < outer)] - sky
        if ended or inner < 0.4:
            continue
        if cells.size < 30:
            # The frame ran out while the galaxy was still there.
            reach, cut, ended = float(inner), True, True
        elif np.percentile(cells, 90) < max(SIGMAS * sigma, FLOOR):
            reach, ended = float(outer), True
    full = (reach or 2.5) * radius_px
    cut = cut or any(inside < 0.98 for outer, inside in seen if outer <= (reach or 2.5) + 1e-9)
    print(json.dumps({"fullRadiusPx": round(full, 1), "cut": cut, "seenByRing": seen}))


if __name__ == "__main__":
    main(sys.argv[1])
