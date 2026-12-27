"""
armMeasure.py: what each node says beyond its place: the light ridge's width and contrast, and the
dust lane's signed offset from the crest (arm widths, + outward) and strength.
"""

import numpy as np
from scipy import ndimage

import armFrame as frame
from armCurve import across, smooth

# A lane is looked for this far inside and outside the crest, in arm widths, and must stand this
# far over the profile's median.
LANE_REACH, LANE_STRENGTH = (-1.2, 0.3), 0.3


def cross_profile(total, points):
    """Width (ln units), crest over the ring mean - 1, and the crest's offset, per node."""
    offset = np.linspace(-0.45, 0.45, 91)
    values, _ = across(total, points, offset)
    values = ndimage.gaussian_filter(values, (2, 1.5))
    ring = total.mean(axis=1)
    rows = frame.V_MIN + (np.arange(frame.NR) + 0.5) * frame.DV
    widths, contrast, centre = np.full(len(points), np.nan), np.zeros(len(points)), np.zeros(len(points))
    for i, profile in enumerate(values):
        near = np.flatnonzero(np.abs(offset) <= 0.07)
        top = near[np.argmax(profile[near])]
        contrast[i] = profile[top] / max(np.interp(points[i, 1], rows, ring), 1e-12) - 1
        left, right = profile[: top + 1].min(), profile[top:].min()
        if profile[top] - max(left, right) < 0.03 * abs(profile[top]):
            continue
        if near[0] < top < near[-1]:
            centre[i] = offset[top]
        half = (profile[top] + max(left, right)) / 2
        below = np.flatnonzero(profile < half)
        lo, hi = below[below < top], below[below > top]
        if len(lo) and len(hi):
            widths[i] = offset[hi[0]] - offset[lo[-1]]
    found = np.isfinite(widths)
    widths = np.interp(np.arange(len(points)), np.flatnonzero(found), widths[found]) if found.any() else np.full(len(points), 0.15)
    widths = ndimage.gaussian_filter1d(ndimage.median_filter(widths, 11, mode="nearest"), 3, mode="nearest")
    contrast = ndimage.gaussian_filter1d(ndimage.median_filter(contrast, 5, mode="nearest"), 1.5, mode="nearest")
    return np.clip(widths, 0.05, 0.4), contrast, ndimage.gaussian_filter1d(ndimage.median_filter(centre, 9, mode="nearest"), 3, mode="nearest")


def crest_contrast(light, points, width):
    """Per node, the crest over the mean of both sides one `width` away, minus 1."""
    values, _ = across(light, points, np.array([-width, 0.0, width]))
    return values[:, 1] / np.maximum((values[:, 0] + values[:, 2]) / 2, 1e-12) - 1


def centred(total, points):
    """Points moved onto the light's crest across them."""
    _, _, shift = cross_profile(total, points)
    _, normal = across(total, points, np.zeros(1))
    return smooth(points + shift[:, None] * normal, 1.5)


def dust_lanes(maps, points, widths):
    """(offset in widths, strength) per node, NaN where no sharp dust map shows a lane."""
    out = np.full((len(points), 2), np.nan)
    dust = ndimage.gaussian_filter(maps["dust"], 1, mode=("nearest", "wrap"))
    steps = np.linspace(-2, 2, 81)
    for i, (point, width) in enumerate(zip(points, widths)):
        local = points[max(i - 8, 0) : i + 9]
        values, normal = across(dust, local, steps * width)
        profile = values[min(i, 8)]
        window = np.flatnonzero((steps >= LANE_REACH[0]) & (steps <= LANE_REACH[1]))
        top = window[np.argmax(profile[window])]
        base = max(float(np.median(profile)), 1e-6)
        at = point + steps[top] * width * normal[min(i, 8)]
        measured = frame.sample(maps["sharp"].astype(np.float32), at[:1], at[1:])[0] > 0.5
        if measured and window[0] < top < window[-1] and profile[top] / base - 1 >= LANE_STRENGTH:
            out[i] = steps[top], profile[top] / base - 1
    return out
