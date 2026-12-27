"""
armFrame.py: the log-polar grid the arm fitter works on, and where a galaxy's inputs lie.
Frame: disc plane, x along the major axis, y down, angle = atan2(y, x), radius 1 = full radius.
Rows are even in ln r and columns in angle, with equal steps, so a log spiral is a straight line.
"""

import json
import os

import numpy as np
from scipy import ndimage

R_MIN, NR, NA = 0.03, 288, 512
V_MIN = np.log(R_MIN)
DV, DU = -V_MIN / NR, 2 * np.pi / NA


def ring_radius():
    return np.exp(V_MIN + (np.arange(NR) + 0.5) * DV)


def sample(image, u, v):
    """Bilinear `image` (NR x NA) at angle `u`, ln radius `v`."""
    rows = np.clip((np.asarray(v) - V_MIN) / DV - 0.5, 0, NR - 1)
    columns = np.asarray(u) / DU - 0.5
    return ndimage.map_coordinates(image, [rows, columns], order=1, mode="grid-wrap")


def load_maps(work, galaxy):
    data = np.load(os.path.join(work, galaxy, "maps.npz"))
    with open(os.path.join(work, galaxy, "info.json")) as handle:
        return dict(data), json.load(handle)


def disc_picture(polar, size, extent=1.05, fill=0):
    """A log-polar map as a face-on square, `extent` radii from the centre to each edge."""
    side = (np.arange(size) + 0.5) / size * 2 * extent - extent
    x, y = np.meshgrid(side, side)
    r = np.hypot(x, y)
    out = sample(polar, np.mod(np.arctan2(y, x), 2 * np.pi), np.log(np.maximum(r, R_MIN)))
    return np.where(r <= 1, out, fill)
