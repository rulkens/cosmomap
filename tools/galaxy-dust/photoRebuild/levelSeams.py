"""
level_seams: a survey mosaic's stripes and tiles, levelled against each other. A straight line at
any angle where the sky steps gives the direction; the sky is then levelled strip by strip along it.
"""

import numpy as np
from scipy import ndimage

# The colour strips' width and length, work pixels; the disc's level over the sky's spread; and the
# colour a strip must be off by, mag, before any is changed.
COLOUR_STRIP, COLOUR_PIECE, DISC_SIGMA, COLOUR_BAND = 2, 40, 5.0, 0.3
# Pixels across the copy the edges are found in, and the sky's first pixel out from the galaxy.
WORK, SKY_FROM = 1000, 1.2
# Work pixels: the gap left at an edge, the depth read either side, and a piece of its length.
GAP, DEPTH, PIECE, BESIDE, STRIP = 2, 10, 60, 24, 3
# An edge stands this many sigma over the profile's grain; a mosaic has at least this many.
EDGE_SIGMA, EDGES_LEAST, PASSES = 8.0, 2, 3


def profile(values, t, size):
    total = np.bincount(t, values, size)
    count = np.bincount(t, minlength=size)
    return total / np.maximum(count, 1), count


def steps_across(values, t, size):
    """Per position along the normal, the sky just past it less the sky just before it."""
    mean, count = profile(values, t, size)
    weight = (count > 150).astype(float)
    total = np.r_[0, np.cumsum(mean * weight)]
    held = np.r_[0, np.cumsum(weight)]
    at = np.arange(size)

    def window(low, high):
        a, b = np.clip(at + low, 0, size), np.clip(at + high, 0, size)
        n = held[b] - held[a]
        return np.where(n > DEPTH / 2, (total[b] - total[a]) / np.maximum(n, 1), np.nan)

    step = np.nan_to_num(window(GAP, GAP + DEPTH) - window(-GAP - DEPTH + 1, -GAP + 1))
    # A slope steps everywhere alike; an edge in one place only.
    return step - (np.roll(step, BESIDE) + np.roll(step, -BESIDE)) / 2


def normal(x, y, theta):
    t = x * np.cos(theta) + y * np.sin(theta)
    s = -x * np.sin(theta) + y * np.cos(theta)
    return np.round(t + 0.75 * x.shape[0]).astype(int), s


def find_angle(sky, x, y, pick, size):
    def power(theta):
        t, _ = normal(x, y, theta)
        step = steps_across(sky[pick], t[pick], size)
        return float(np.sum(np.sort(step**2)[-40:]))

    best = max(np.radians(np.arange(0, 180)), key=power)
    return max(best + np.radians(np.arange(-1, 1.05, 0.2)), key=power)


def edges_across(sky, x, y, outside):
    """The direction that steps most and where along its normal it steps sharply."""
    size = int(1.5 * sky.shape[0]) + 2
    theta = find_angle(sky, x, y, outside, size)
    t, _ = normal(x, y, theta)
    step = steps_across(sky[outside], t[outside], size)
    mean, count = profile(sky[outside], t[outside], size)
    # The profile's own grain, from neighbouring bins: its steps are what is looked for, so they
    # must not count as noise.
    grain = np.abs(np.diff(mean))[(count[1:] > 150) & (count[:-1] > 150)]
    noise = 1.4826 * np.median(grain) * (1 / DEPTH) ** 0.5 + 1e-12
    edges = []
    for at in np.argsort(-np.abs(step)):
        if np.abs(step[at]) < EDGE_SIGMA * noise:
            break
        if all(abs(at - other) > GAP + DEPTH for other in edges):
            edges.append(int(at))
    return theta, edges


def strips(sky, x, y, outside, theta):
    """The sky as it runs in narrow strips along `theta`, carried across the galaxy from both sides."""
    t, s = normal(x, y, theta)
    row = (t // STRIP).astype(int)
    rows = int(row.max()) + 1
    column = ((s - s.min()) // PIECE).astype(int)
    columns = int(column.max()) + 1
    cell = np.where(outside, row * columns + column, -1)
    index = np.arange(rows * columns)
    count = ndimage.sum_labels(outside, cell, index).reshape(rows, columns)
    value = ndimage.median(sky, cell, index).reshape(rows, columns)
    middles = s.min() + (np.arange(columns) + 0.5) * PIECE
    levels = np.full((rows, columns), np.nan)
    for i in range(rows):
        held = count[i] >= STRIP * PIECE / 5
        if held.sum() >= 2:
            levels[i] = np.interp(middles, middles[held], ndimage.median_filter(value[i][held], 3, mode="nearest"))
    known = np.flatnonzero(np.isfinite(levels[:, 0]))
    levels = np.stack([np.interp(np.arange(rows), known, levels[known, j]) for j in range(columns)], 1)
    place = [t / STRIP - 0.5, (s - middles[0]) / PIECE]
    field = ndimage.map_coordinates(levels, place, order=1, mode="nearest").astype(np.float32)
    return field - np.median(field[outside])


def galaxy_frame(size, at, job):
    """A `size` square of `at` arcsec pixels: its coordinates and each pixel's radius in the
    galaxy's own ellipse, arcsec."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) - (size - 1) / 2
    east, north = -x * at, y * at
    pa, q = np.radians(job["paDeg"] or 0), max(job["axisRatio"], 0.3)
    radius = np.hypot(east * np.sin(pa) + north * np.cos(pa), (east * np.cos(pa) - north * np.sin(pa)) / q)
    return x, y, radius


def level_seams(band, pixel, job):
    """`band` with its mosaic strips levelled, and the normals (deg) of the directions found."""
    factor = max(int(np.ceil(band.shape[0] / WORK)), 1)
    n = band.shape[0] // factor * factor
    blocks = band[:n, :n].reshape(n // factor, factor, n // factor, factor)
    small = np.median(blocks, axis=(1, 3)) if factor > 1 else band[:n, :n].copy()
    sky = ndimage.median_filter(small, 7)
    size = small.shape[0]
    x, y, radius = galaxy_frame(size, pixel * band.shape[0] / size, job)
    ellipse = radius / job["radiusArcsec"]
    low, middle, high = np.percentile(sky[ellipse > SKY_FROM], [16, 50, 84])
    spread = (high - low) / 2
    framed = np.maximum(np.abs(x), np.abs(y)) < 0.48 * size
    outside = framed & (ellipse > SKY_FROM) & (np.abs(sky - middle) < 5 * spread)
    # Star glows and the dark pockets sky subtraction leaves must not outweigh a faint edge.
    level = np.clip(sky, middle - 2.5 * spread, middle + 2.5 * spread)
    total, angles = np.zeros_like(sky), []
    for _ in range(PASSES):
        theta, found = edges_across(level - total, x, y, outside)
        if len(found) < EDGES_LEAST or any(abs(np.cos(theta - other)) > 0.99 for other in angles):
            break
        angles.append(theta)
        total += strips(level - total, x, y, outside, theta)
    full = ndimage.zoom(total, band.shape[0] / size, order=1)
    return (band - full[: band.shape[0], : band.shape[1]]).astype(np.float32), np.degrees(angles).round(1).tolist()


def level_colour(cube, pixel, job, normal_degrees):
    """The g band with the strips' colour taken out inside the galaxy, where the sky says nothing:
    a sky subtracted per scan leaves the disc's g-r in bands, which the radial profile does not
    explain. The (g, r) cube is in nanomaggies; only g is changed."""
    g, r = cube
    factor = max(int(np.ceil(r.shape[0] / WORK)), 1)
    size = r.shape[0] // factor
    small = [
        ndimage.median_filter(np.median(b[: size * factor, : size * factor].reshape(size, factor, size, factor), axis=(1, 3)), 7)
        for b in cube
    ]
    x, y, radius = galaxy_frame(size, pixel * r.shape[0] / size, job)
    blurred = ndimage.gaussian_filter(small[1], 8)
    # The disc stands this many times over the sky's spread.
    labels, _ = ndimage.label(blurred > DISC_SIGMA * np.std(blurred[radius > SKY_FROM * job["radiusArcsec"]]))
    disc = (labels == labels[size // 2, size // 2]) & (labels > 0)
    if not disc.any():
        return g
    low = np.percentile(small[1][disc], 2)
    colour = -2.5 * np.log10(np.maximum(small[0], low) / np.maximum(small[1], low))
    rings = np.minimum((radius / job["radiusArcsec"] * 100).astype(int), 199)
    profile = np.nan_to_num(ndimage.median(colour, np.where(disc, rings, -1), np.arange(200)))
    residual = colour - ndimage.gaussian_filter1d(profile, 2)[rings]
    t, s = normal(x, y, np.radians(normal_degrees))
    row = (t - t.min()) // COLOUR_STRIP
    column = ((s - s.min()) // COLOUR_PIECE).astype(int)
    rows, columns = int(row.max()) + 1, int(column.max()) + 1
    cell = np.where(disc, row * columns + column, -1)
    index = np.arange(rows * columns)
    count = ndimage.sum_labels(disc, cell, index).reshape(rows, columns)
    value = np.nan_to_num(ndimage.median(residual, cell, index)).reshape(rows, columns)
    weight = np.where(count > COLOUR_PIECE * COLOUR_STRIP / 4, count, 0)
    soft = lambda a: ndimage.gaussian_filter(a, (0, 0.7))
    levels = soft(value * weight) / np.maximum(soft(weight), 1e-9)
    place = [(t - t.min()) / COLOUR_STRIP - 0.5, (s - s.min()) / COLOUR_PIECE - 0.5]
    field = ndimage.map_coordinates(levels, place, order=1, mode="nearest") * ndimage.gaussian_filter(disc.astype(np.float32), 4)
    # Arms crossing a strip leave this little; a band of bad sky leaves more.
    if np.percentile(np.abs(field[disc]), 99) < COLOUR_BAND:
        return g
    full = ndimage.zoom(field, g.shape[0] / size, order=1)[: g.shape[0], : g.shape[1]]
    return (g * 10 ** (0.4 * full)).astype(np.float32)
