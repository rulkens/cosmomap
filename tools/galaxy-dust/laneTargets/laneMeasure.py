"""
laneMeasure.py: dust lanes from a galaxy's deprojected g and r: a narrow dip that is also redder
than the light round it. All lengths are in pc through `Grid.u`, so galaxies share the settings.
"""

import numpy as np
from scipy import ndimage as nd
from scipy.special import erf

TUNED_PX_PC = 23.7  # the pixel the lengths below are written for
CLOSING = 15  # ~360 pc: wider than a lane, narrower than an arm
# Thresholds stand this many spreads over a galaxy's own lane-free cells, so all share one
# false-alarm rate. The spread is read on the low side, where no dust sits.
Z_DIM, Z_RED = 1.5, 1.2
RING_EDGES = (0, 0.2, 0.35, 0.5, 0.65, 0.8, 1.0)
GAP = 13  # ~300 pc, about one lane width
LONG = 42  # ~1 kpc
TOUCH = 8
# Surface brightness, nanomaggies per square arcsec (about 25 mag): fainter is sky and halo.
FAINT = 0.08
ANGLES = 12


class Grid:
    """A face-on square over the disc's -1..1; `u` is this pixel's share of the tuned one."""

    def __init__(self, radius_kpc, most=1800):
        self.n = int(min(round(2 * radius_kpc * 1000 / TUNED_PX_PC), most))
        self.u = TUNED_PX_PC * self.n / (2 * radius_kpc * 1000)
        self.side = (np.arange(self.n) + 0.5) * 2 / self.n - 1
        self.x, self.z = np.meshgrid(self.side, self.side)
        self.radius = np.hypot(self.x, self.z)

    def px(self, tuned):
        return tuned * self.u

    def odd(self, tuned):
        return max(3, int(round(tuned * self.u)) | 1)


def blur(value, sigma, keep):
    """Gaussian over the kept cells alone."""
    weight = nd.gaussian_filter(keep.astype(np.float32), sigma)
    summed = nd.gaussian_filter(np.where(keep, value, 0).astype(np.float32), sigma)
    return summed / np.maximum(weight, 1e-4)


def chance(value):
    return 0.5 * (1 + erf(value / np.sqrt(2)))


def own_scatter(grid, value, lit):
    """Median and low-side spread of `value` over the lit cells, ring by ring."""
    middles, medians, spreads = [], [], []
    for low, high in zip(RING_EDGES[:-1], RING_EDGES[1:]):
        ring = lit & (grid.radius >= low) & (grid.radius < high)
        if ring.sum() < 500:
            continue
        below, median = np.percentile(value[ring], [16, 50])
        middles.append((low + high) / 2)
        medians.append(median)
        spreads.append(median - below)
    if not middles:
        return np.zeros_like(grid.radius), np.full_like(grid.radius, np.inf)
    return (np.interp(grid.radius, middles, medians), np.interp(grid.radius, middles, spreads))


def measure(grid, g, r, valid, faint):
    """Dimming where it is also reddening. `faint` is FAINT in the image's flux per pixel."""
    px = grid.px
    g1, r1 = nd.gaussian_filter(g, px(1.2)), nd.gaussian_filter(r, px(1.2))
    mean = (g1 + r1) / 2
    lum = np.maximum(mean, 1e-4)
    gr = -2.5 * np.log10(np.maximum(g1, 1e-4) / np.maximum(r1, 1e-4))
    rim = valid & (grid.radius > 0.85)
    # Unclipped: half an empty rim is under zero, and clipping it would hide the noise.
    rest = mean - nd.median_filter(mean, grid.odd(7))
    floor = 1.4826 * np.median(np.abs(rest[rim] - np.median(rest[rim])))
    wide = blur(gr, px(30), valid)
    # Blue bright knots say nothing about the disc under them.
    knot = (blur(lum, px(3), valid) > 1.12 * blur(lum, px(20), valid)) & (
        nd.gaussian_filter(gr, px(2)) < wide - 0.08
    )
    knot = nd.binary_dilation(knot, iterations=max(1, round(px(3))))
    filled = np.where(knot, blur(lum, px(8), valid & ~knot), lum)
    # A closing narrower than an arm leaves arm and interarm alone, so neither is called dust.
    inner = valid & (grid.radius > 0.1) & (grid.radius < 0.7)
    dims = []
    for width in (grid.odd(CLOSING), grid.odd(2 * CLOSING - 1)):
        above = blur(nd.grey_closing(filled, size=(width, width)), width / 6, valid)
        dim = np.log(np.maximum(above, 1e-4) / np.maximum(filled, 1e-4))
        dims.append(dim - np.median(dim[inner]))
    dim = np.maximum(dims[0], 0.7 * dims[1])
    env = filled * np.exp(np.maximum(dim, 0))
    ref = blur(gr, px(14), valid & ~knot & (dim < 0.03))
    red = nd.gaussian_filter(gr, px(1.5)) - ref
    # Judged on the light round a cell, so a lone bright spot on empty sky does not count.
    around = blur(mean, px(20), valid)
    seen = np.clip((np.minimum(around, mean) / floor - 5) / 10, 0, 1)
    seen *= np.clip(around / faint - 1, 0, 1)
    lit = valid & ~knot & (seen > 0.5)
    odds = 1.0
    least = {}
    for name, value, z in (("dim", dim, Z_DIM), ("red", red, Z_RED)):
        median, spread = own_scatter(grid, value, lit)
        least[name] = median + z * spread
        odds = odds * chance((value - least[name]) / np.maximum(0.5 * spread, 1e-4))
    amount = np.where(valid & ~knot, np.maximum(dim, 0) * odds * seen, 0)
    return {
        "amount": amount.astype(np.float32),
        "odds": odds.astype(np.float32),
        "seen": seen.astype(np.float32),
        "knot": knot,
        # The weakest amount that counts as a lane in this galaxy.
        "lane": 0.5 * float(np.median(least["dim"][lit])) if lit.any() else np.inf,
        # The light with its knots filled: lanes stay, gaps between young clumps do not.
        "filled": filled,
        "env": env,
        "ref": ref,
    }


def along_lanes(grid, amount):
    """The direction lanes run at each pixel, from the structure tensor of the lanes themselves."""
    smooth = nd.gaussian_filter(amount, grid.px(3))
    gy, gx = np.gradient(smooth)
    xx, yy, xy = (nd.gaussian_filter(v, grid.px(30)) for v in (gx * gx, gy * gy, gx * gy))
    return np.mod(0.5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2, np.pi)


def close_gaps(grid, amount, direction):
    """Grey closing with a short line turned to the local direction: beads become lanes."""
    half = grid.odd(GAP) // 2
    out = amount.copy()
    turn = np.round(direction / np.pi * ANGLES).astype(int) % ANGLES
    for i in range(ANGLES):
        angle = i * np.pi / ANGLES
        line = np.zeros((2 * half + 1,) * 2, bool)
        for step in range(-half, half + 1):
            line[half + round(step * np.sin(angle)), half + round(step * np.cos(angle))] = True
        here = turn == i
        out[here] = nd.grey_closing(amount, footprint=line)[here]
    return out


def drop_specks(grid, amount, direction, lane):
    """Keeps patches long along the local direction, and whatever touches one."""
    labels, count = nd.label(amount > lane, structure=np.ones((3, 3)))
    if not count:
        return np.zeros_like(amount)
    index = np.arange(1, count + 1)
    cos2 = nd.mean(np.cos(2 * direction), labels, index)
    sin2 = nd.mean(np.sin(2 * direction), labels, index)
    mean = np.concatenate([[0], 0.5 * np.arctan2(sin2, cos2)])
    y, x = np.indices(amount.shape)
    along = x * np.cos(mean[labels]) + y * np.sin(mean[labels])
    length = nd.maximum(along, labels, index) - nd.minimum(along, labels, index)
    long = np.concatenate([[False], length >= grid.px(LONG)])[labels]
    near = nd.binary_dilation(long, iterations=max(1, round(grid.px(TOUCH))))
    touching = np.concatenate([[False], nd.maximum(near, labels, index) > 0])
    keep = nd.binary_dilation(touching[labels], iterations=max(1, round(grid.px(3))))
    return np.where(keep, amount, 0).astype(np.float32)


def lanes(grid, g, r, valid, faint):
    """`measure`, then gaps closed and specks dropped."""
    found = measure(grid, g, r, valid, faint)
    direction = along_lanes(grid, found["amount"])
    closed = close_gaps(grid, found["amount"], direction)
    found["amount"] = np.where(valid, drop_specks(grid, closed, direction, found["lane"]), 0)
    return found
