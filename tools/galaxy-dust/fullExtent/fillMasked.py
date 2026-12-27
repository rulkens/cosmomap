"""
fill_masked: what a disc map's mask hides (a companion galaxy), made up from the disc itself. The
level is the ring's, from the azimuths on both sides; the structure is the same radius turned by
the symmetry (180, 120 or 90 degrees) that best matches what is seen, which keeps spiral arms in
step. Maps are [rings, azimuths] over a full turn.
"""

import numpy as np
from scipy import ndimage

TURNS = (1 / 2, 1 / 3, 2 / 3, 1 / 4, 3 / 4)
# Cells (rings, azimuths) over which the level is smoothed, and the blend past the mask's edge.
LEVEL, FEATHER = (0.02, 0.04), 0.015


def ring_level(values, mask):
    """Each cell's ring level: interpolated across the mask along azimuth, then smoothed."""
    rings, az = values.shape
    filled = values.astype(np.float64).copy()
    angle = np.arange(az)
    for row in np.nonzero(mask.any(1))[0]:
        seen = ~mask[row]
        if seen.any():
            filled[row, mask[row]] = np.interp(angle[mask[row]], angle[seen], filled[row, seen], period=az)
    return ndimage.gaussian_filter(filled, (LEVEL[0] * rings, LEVEL[1] * az), mode=("nearest", "wrap"))


def fill_masked(values, mask):
    """`values` with `mask` filled, softly joined; `values` itself where nothing is masked."""
    if not mask.any():
        return values
    rings, az = values.shape
    level = ring_level(values, mask)
    texture = np.clip(values / np.maximum(level, 1e-12), 0.3, 3)
    rows = np.nonzero(mask.any(1))[0]

    def match(turn):
        k = round(turn * az)
        both = ~mask[rows] & ~np.roll(mask, k, 1)[rows]
        a, b = texture[rows][both], np.roll(texture, k, 1)[rows][both]
        return np.corrcoef(a, b)[0, 1] if both.sum() > 16 and a.std() > 0 else -1

    k = round(max(TURNS, key=match) * az)
    donor = np.where(np.roll(mask, k, 1), 1, np.roll(texture, k, 1))
    weight = ndimage.gaussian_filter(mask.astype(np.float32), (FEATHER * rings, FEATHER * az), mode=("nearest", "wrap"))
    weight = np.where(mask, 1, np.clip(2 * weight, 0, 1))
    return ((1 - weight) * values + weight * level * donor).astype(values.dtype)
