# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
nuclearDust.py: a galaxy's dust near its nucleus, where 8 um is the glow of star-forming gas
more than its amount. There it is held to the level of the ring outside, and the photo says where
in that the dust lies: in the cells dimmer and redder than the rest of their ring. Writes
`<derivedDir>/nucleus.f32`, which writeGalaxyDustGuide.ts takes in place of `column.f32`.
Usage: uv run --script tools/galaxy-dust/nuclearDust.py <seed.json> <id> <derivedDir>
       <cutout.fits>
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

import extractGalaxyDust as dust

# Radius the hold reaches to and the width it lets go over, arcsec.
NUCLEUS, BLEND = 48, 16
# Ring outside the nucleus whose column sets the level (arcsec), and the percentile of it taken.
LEVEL_RING, LEVEL = (48, 72), 75
# Ring percentiles read as the unobscured light and as the dust-free g-r.
CLEAR_LIGHT, CLEAR_COLOUR = 85, 30
# g-r excess at which a dim cell counts wholly as dust, not as a gap between stars.
REDDENED = 0.08
# Light in front of the dust, as extractGalaxyLight.py takes it, and the least left behind it.
FRONT, LEAST = 0.2, 0.2
# Column with no lane in the photo, and the most a lane takes, both in levels.
HAZE, DEEPEST = 0.25, 3
SAMPLES = 4


def nuclear_column(column, r_min, g, r, unit):
    """
    `column` (rings x az, log-polar from `r_min` to 1) with its nucleus held to the ring outside
    it, shaped by the dust `g, r` show, sampled SAMPLES times finer in both axes. `unit` is disc
    radius 1 in arcsec.
    """
    rings, az = column.shape
    split = lambda a: a.reshape(rings, SAMPLES, az, SAMPLES).mean((1, 3))
    g, r = split(g), split(r)
    light = (g + r) / 2
    colour = -2.5 * np.log10(np.maximum(g, 1e-9) / np.maximum(r, 1e-9))
    radius = r_min ** (1 - (np.arange(rings) + 0.5) / rings) * unit
    inside = np.nonzero(radius < NUCLEUS)[0]

    # Rings pooled with their neighbours: a lane across one thin ring must not set its own zero.
    tau = np.zeros_like(column)
    for ring in inside:
        pool = slice(max(ring - 8, 0), ring + 9)
        seen = np.clip(light[ring] / max(np.percentile(light[pool], CLEAR_LIGHT), 1e-9), 0, 1)
        red = np.clip((colour[ring] - np.percentile(colour[pool], CLEAR_COLOUR)) / REDDENED, 0, 1)
        tau[ring] = -np.log(np.clip((seen - FRONT) / (1 - FRONT), LEAST, 1)) * red

    level = np.percentile(column[(radius >= LEVEL_RING[0]) & (radius < LEVEL_RING[1])], LEVEL)
    area = radius[inside, None] ** 2
    mean_tau = max((area * tau[inside]).sum() / (area.sum() * az), 1e-9)
    held = np.minimum(column, level * np.minimum(HAZE + (1 - HAZE) * tau / mean_tau, DEEPEST))
    weight = np.clip((NUCLEUS - radius) / BLEND, 0, 1)[:, None]
    return (weight * held + (1 - weight) * column).astype(column.dtype)


def main(seed_path, galaxy, derived, image_path):
    with open(seed_path) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == galaxy)
    with open(os.path.join(derived, "column.json")) as handle:
        grid = json.load(handle)
    column = np.fromfile(os.path.join(derived, "column.f32"), np.float32).reshape(grid["rings"], grid["az"])
    with fits.open(image_path, memmap=False) as hdus:
        cube = np.nan_to_num(hdus[0].data.astype(np.float32)[:2])
        wcs = WCS(hdus[0].header).celestial

    rows, columns = grid["rings"] * SAMPLES, grid["az"] * SAMPLES
    radius = grid["rMin"] ** (1 - (np.arange(rows) + 0.5) / rows)
    angle = (np.arange(columns) + 0.5) * 2 * np.pi / columns
    px, py = wcs.world_to_pixel_values(
        *dust.disc_to_sky(entry, np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle)))
    )
    g, r = (ndimage.map_coordinates(band, np.array([py, px]), order=1) for band in cube)
    unit = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    nuclear_column(column, grid["rMin"], g, r, unit).tofile(os.path.join(derived, "nucleus.f32"))
    print(galaxy, "nucleus held to the level outside it")


if __name__ == "__main__":
    main(*sys.argv[1:5])
