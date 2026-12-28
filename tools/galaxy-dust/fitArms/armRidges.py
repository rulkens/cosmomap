"""
armRidges.py: how much a curve through each cell of (angle, ln r) lies on a ridge of light, by the
tangent it runs at. Young light leads, old light supports; the arm is the light's crest.
"""

import numpy as np
from scipy import ndimage

import armFrame as frame

# Ridge filter scales in grid cells (about 4, 7 and 11 % of the radius), and orientations.
SCALES, ORIENTATIONS = (3, 6, 9), 12
YOUNG, OLD = 0.6, 0.4
# The radius the faint level is read at.
FAINT = 0.7


def ridge_responses(image, floor, mask):
    """Response to a bright ridge for each orientation of its tangent, >= 0."""
    z = np.log(np.maximum(image, 0) + floor)
    z = np.where(mask, np.median(z[~mask]), z)
    z = z - ndimage.gaussian_filter1d(np.median(z, axis=1), 0.3 / frame.DV)[:, None]
    best = np.zeros((ORIENTATIONS,) + z.shape, np.float32)
    for sigma in SCALES:
        second = lambda order: sigma**2 * ndimage.gaussian_filter(z, sigma, order=order, mode=("nearest", "wrap"))
        vv, uu, uv = second((2, 0)), second((0, 2)), second((1, 1))
        for k in range(ORIENTATIONS):
            angle = k * np.pi / ORIENTATIONS
            s, c = np.sin(angle), np.cos(angle)
            best[k] = np.maximum(best[k], -(s * s * uu - 2 * s * c * uv + c * c * vv))
    best[:, mask] = 0
    return best


def faint_level(image):
    """The median light of the ring at FAINT: the disc's own faint outskirts."""
    return float(np.median(image[np.abs(frame.ring_radius() - FAINT) < 0.03]))


def score_volume(maps, info):
    r = frame.ring_radius()
    band = (r > 0.12) & (r < 0.85)
    out = 0
    for name, share, noise in (("young", YOUNG, "youngNoise"), ("total", OLD, "totalNoise")):
        # Light well under the faint level reads flat, so no ridge grows in the sky.
        response = ridge_responses(maps[name], max(faint_level(maps[name]), 4 * info[noise], 1e-9), maps["masked"])
        unit = float(np.percentile(response[:, band], 90))
        out = out + share * np.tanh(response / max(unit, 1e-6))
    return out.astype(np.float32)


def score_at(volume, u, v, tangent):
    """The score at (u, v) for a curve running at `tangent` (radians in (u, v))."""
    k = np.mod(tangent, np.pi) / np.pi * ORIENTATIONS
    rows = np.clip((v - frame.V_MIN) / frame.DV - 0.5, 0, frame.NR - 1)
    columns = u / frame.DU - 0.5
    return ndimage.map_coordinates(volume, [np.broadcast_to(k, u.shape), rows, columns], order=1, mode="grid-wrap")


def winding(volume):
    """+1 when the galaxy's arms turn to larger angles outward, -1 to smaller: the light's own
    ridges say which, as a short or near-circular trace cannot."""
    r = frame.ring_radius()
    energy = (volume[:, (r > 0.2) & (r < 0.85)] ** 2).sum(axis=(1, 2))
    steps = np.arange(ORIENTATIONS) * 180 / ORIENTATIONS
    ahead = energy[(steps >= 15) & (steps <= 45)].sum()
    behind = energy[(steps >= 135) & (steps <= 165)].sum()
    return 1 if ahead > behind else -1
