"""
armCurve.py: curves in (angle, ln r) as point lists: resampling, smoothing, the fit along the
normals by dynamic programming, and the light profile across a curve.
"""

import numpy as np
from scipy import ndimage

import armFrame as frame
from armRidges import score_at

# Node spacing along a curve, in (radians, ln r) units.
DS = 0.06
# Penalties on offset (per corridor), offset slope and bend.
PRIOR, SLOPE, BEND = 0.15, 0.3, 0.012


def resample(points, spacing=DS):
    step = np.hypot(*np.diff(points, axis=0).T)
    keep = np.r_[True, step > 1e-6]
    points = points[keep]
    along = np.r_[0, np.cumsum(step[keep[1:]])]
    at = np.linspace(0, along[-1], max(int(round(along[-1] / spacing)) + 1, 4))
    return np.stack([np.interp(at, along, points[:, i]) for i in (0, 1)], 1)


def smooth(points, sigma):
    """Gaussian along the curve; the ends are reflected through themselves, so they stay put."""
    pad = min(int(4 * sigma) + 1, len(points) - 1)
    head = 2 * points[0] - points[pad:0:-1]
    tail = 2 * points[-1] - points[-2 : -pad - 2 : -1]
    out = ndimage.gaussian_filter1d(np.vstack([head, points, tail]), sigma, axis=0)
    return out[pad : pad + len(points)]


def pitch_of(points):
    """The mean pitch of a curve, radians in 0..pi/2."""
    return float(np.arctan2(abs(points[-1, 1] - points[0, 1]), abs(points[-1, 0] - points[0, 0])))


def directions(points):
    tangent = np.gradient(smooth(points, 4), axis=0)
    tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-9)
    normal = np.stack([-tangent[:, 1], tangent[:, 0]], 1)
    return tangent, normal


def solve(volume, points, corridor, fixed=0, count=25):
    """Offsets along the normals that best follow the score; the first `fixed` nodes stay."""
    tangent, normal = directions(points)
    n = len(points)
    offset = np.linspace(-corridor, corridor, count)
    u = points[:, None, 0] + offset[None, :] * normal[:, None, 0]
    v = points[:, None, 1] + offset[None, :] * normal[:, None, 1]
    heading = np.arctan2(tangent[:, 1], tangent[:, 0])
    unary = -score_at(volume, u, v, heading[:, None]) + PRIOR * (offset / corridor) ** 2
    for i in range(fixed):
        unary[i] = 1e3
        unary[i, count // 2] = 0
    pair = SLOPE * ((offset[None, :] - offset[:, None]) / DS) ** 2
    bend = BEND * ((offset[None, None, :] - 2 * offset[None, :, None] + offset[:, None, None]) / DS**2) ** 2
    cost = unary[0][:, None] + unary[1][None, :] + pair
    back = np.zeros((n, count, count), np.int16)
    for i in range(2, n):
        total = cost[:, :, None] + bend
        back[i] = np.argmin(total, axis=0)
        cost = np.min(total, axis=0) + pair + unary[i][None, :]
    a, b = np.unravel_index(np.argmin(cost), cost.shape)
    picks = [b, a]
    for i in range(n - 1, 1, -1):
        a, b = back[i, a, b], a
        picks.append(a)
    return points + offset[np.array(picks[::-1])][:, None] * normal


def node_scores(volume, points):
    tangent, _ = directions(points)
    return score_at(volume, points[:, 0], points[:, 1], np.arctan2(tangent[:, 1], tangent[:, 0]))


def across(image, points, offset):
    """`image` along each node's normal, turned to point outward; `offset` in ln units."""
    _, normal = directions(points)
    normal = np.where(normal[:, 1:] < 0, -normal, normal)
    u = points[:, None, 0] + offset[None, :] * normal[:, None, 0]
    v = points[:, None, 1] + offset[None, :] * normal[:, None, 1]
    return frame.sample(image, u, v), normal


def prominence(total, points):
    """How far the light under each node stands above the darker flank on each side."""
    values, _ = across(total, points, np.linspace(-0.3, 0.3, 41))
    values = ndimage.gaussian_filter1d(values, 1.5, axis=1)
    crest = values[:, 14:27].max(axis=1)
    flank = np.maximum(values[:, :21].min(axis=1), values[:, 20:].min(axis=1))
    return crest / np.maximum(flank, 1e-9) - 1


def sample_mask(mask, points):
    return frame.sample(mask.astype(np.float32), points[:, 0], points[:, 1])
