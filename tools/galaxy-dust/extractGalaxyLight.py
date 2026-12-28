#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
extractGalaxyLight.py: a g,r cutout to the renderer's light guide, 192 x 64 log-polar maps of
young (blue excess) and old light, dust-free, in the frame of the galaxy's dust column map,
and the disc's amount of dust from how much redder the photo is where the map has dust.
Writes <raw>/<id>/derived/light.json; refuses a cutout with a straight step edge in it.
Usage: uv run --script tools/galaxy-dust/extractGalaxyLight.py <seed.json> <rawDir> <id> <cutout.fits> [square]
`square` writes the square grid and no bulge or bar, for a disc without a centre (irregulars).
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

import extractGalaxyDust as dust
import galaxyMap
from splitYoung import young_light
from splitGalaxyCentre import split_galaxy_centre

AZ, RINGS = 192, 64
# A square guide's cells a side, and the photo samples a side of each.
SQUARE, SQUARE_SAMPLES = 192, 4
# g-r magnitudes a colour byte spans; `lightGuideComponents.ts` reads it back.
COLOUR_RANGE = (-0.2, 1.4)
# Grid a side the lanes are read on, the disc radii read, and the width a lane is narrower than.
DIP_SIZE, DIP_REACH, LANE_WIDTH = 512, (0.08, 0.6), (17, 17)
# A_V per unit of photo lane depth over the column's, fitted to lanes the renderer shows: the
# median of m51, NGC 4535, 628, 3351 and 5248. The clamp keeps a little dust in a smooth photo.
AV_PER_DEPTH, AV_RANGE = 0.54, (0.05, 1.0)
# Radius of the nucleus, and the most a cell there counts towards the column's mean, in means of
# the annulus outside: 8 um glows there beyond the dust it has, up to 100 times.
NUCLEUS_REACH, NUCLEUS_MOST = 0.15, 3
# An irregular's infrared map is mostly hot grains and noise, no column: it gets almost no dust.
IRREGULAR_AV = 0.05
# A_V the colour correction below was fitted at; its optical depth follows the measured one.
AV_FITTED = 0.45
# Face-on V-band optical depth of the mean disc, and g and r relative to V: closer together than
# the sky's law, fitted to the colours the renderer shows.
TAU_MEAN, BANDS = 0.69, (1.1, 0.94)
# The share of light in front of the dust, fitted to the renderer's own transmission of a
# generated map at its default A_V, against the column over its mean inside 0.7.
FRONT = 0.2
# Samples a side of the grid the bulge and bar are fitted on, and the seeing of the cutouts.
CENTRE, PSF_ARCSEC = 1201, 0.6
# A compact source redder than this in g-r is behind or in front of the disc: clusters and HII
# regions are blue. Its width bound and the nucleus it must miss are in image pixels and widths.
RED_GR, RED_WIDTH, RED_NUCLEUS = 1.15, 40, 0.06
RED_STEP = 4
# Stars are already out of a survey picture: inside this radius the masks below take its lanes for
# red sources and its core's structure for artefacts, and filling those cut facets out of the core.
INNER_DISC = 0.6
# Percentile of g/r taken as the colour of an old population.
OLD_COLOUR = 15
# A tile step's score in units of pixel noise: clean bands stay under 4, a broken one is near 9.
STEP_LIMIT = 4.0


def step_score(band):
    """The strongest step along a long straight run of rows or columns, in pixel noise."""
    size = band.shape[0]
    run = int(0.15 * size)
    worst = 0.0
    for image in (band, band.T):
        step = image[:, 3:] - image[:, :-3]
        noise = 1.4826 * np.median(np.abs(step)) + 1e-9
        blocks = step[: step.shape[0] // run * run].reshape(-1, run, step.shape[1])
        middle = np.median(blocks, 1)
        agree = (np.sign(blocks) == np.sign(middle)[:, None, :]).mean(1)
        sharp = np.abs(middle - ndimage.median_filter(middle, (1, 31))) / noise
        # A nucleus has straight-looking flanks of its own.
        rows = (np.arange(len(middle)) + 0.5) * run
        columns = np.arange(middle.shape[1])
        nucleus = np.hypot(*np.meshgrid(columns - size / 2, rows - size / 2)) < 0.15 * size
        worst = max(worst, float(np.where((agree > 0.97) & ~nucleus, sharp, 0).max()))
    return worst


def artefacts(cube):
    """Compact light in one band only (trails, cosmic rays, bleeds) and saturated cores."""
    high = [band - ndimage.median_filter(band, 9) for band in cube]
    sigma = [1.4826 * np.median(np.abs(h)) + 1e-9 for h in high]
    g, r = (h / s for h, s in zip(high, sigma))
    alone = ((g > 10) & (r < 2)) | ((r > 10) & (g < 2))
    dead = (~np.isfinite(cube[0]) | ~np.isfinite(cube[1])) | (cube[0] == 0) | (cube[1] == 0)
    return ndimage.binary_dilation(alone, iterations=3) | ndimage.binary_dilation(dead, iterations=5)


def lane_depth(image, good):
    """How far, in ln, the light sits below its surroundings in narrow dark valleys."""
    smooth = np.maximum(ndimage.gaussian_filter(image.astype(np.float32), 1.2), 1e-6)
    return float(np.log(ndimage.grey_closing(smooth, size=LANE_WIDTH) / smooth)[good].mean())


def column_unit(column, covered, radius):
    """The column that counts as one mean: the map's inside 0.7, its nucleus held down."""
    outside = column[covered & (radius > NUCLEUS_REACH) & (radius < 0.7)].mean()
    held = np.where(radius < NUCLEUS_REACH, np.minimum(column, NUCLEUS_MOST * outside), column)
    return max(held[covered & (radius < 0.7)].mean(), 1e-9)


def dust_av(entry, grid, column, covered, cube, wcs, stars):
    """Mean face-on A_V from the photo: its dark lanes against what the map's column would cast
    at the fitted A_V. Colour is not used, as young light moves it more than dust does."""
    side = (np.arange(DIP_SIZE) + 0.5) * 2 / DIP_SIZE - 1
    x, y = np.meshgrid(side, side)
    radius = np.hypot(x, y)
    rings, turns = column.shape
    ring = (1 - np.log(np.maximum(radius, grid["rMin"])) / np.log(grid["rMin"])) * rings
    turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * turns
    nearest = np.clip(ring.astype(int), 0, rings - 1), np.minimum(turn.astype(int), turns - 1)
    px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    g, r = (ndimage.map_coordinates(band, np.array([py, px], np.float32), order=1) for band in cube)
    at = np.array([(y + 1) * dust.WORK, (x + 1) * dust.WORK], np.float32)
    seen = covered[nearest] & (radius < 1)
    amount = np.where(seen, np.nan_to_num(column[nearest]), 0)
    amount /= column_unit(amount, seen, radius)
    amount = np.where(radius < NUCLEUS_REACH, np.minimum(amount, NUCLEUS_MOST), amount)
    cast = FRONT + (1 - FRONT) * np.exp(-ndimage.gaussian_filter(amount, 1) * TAU_MEAN)
    good = seen & (ndimage.map_coordinates(stars.astype(np.float32), at, order=0) < 0.5)
    good &= (radius > DIP_REACH[0]) & (radius < DIP_REACH[1])
    depth = lane_depth(np.maximum((g + r) / 2, 0), good)
    return float(np.clip(AV_PER_DEPTH * depth / max(lane_depth(cast, good), 1e-6), *AV_RANGE))


def background(band):
    """The median RED_WIDTH across, read on every RED_STEP-th pixel: in full a wide cutout takes
    minutes a band."""
    small = ndimage.median_filter(band[::RED_STEP, ::RED_STEP], RED_WIDTH // RED_STEP)
    return np.repeat(np.repeat(small, RED_STEP, 0), RED_STEP, 1)[: band.shape[0], : band.shape[1]]


def red_sources(cube):
    """Foreground red dwarfs and background galaxies, which have no Gaia motion to go by."""
    g, r = (np.nan_to_num(band) - background(np.nan_to_num(band)) for band in cube)
    noise = 1.4826 * np.median(np.abs(r))
    hit = (r > 10 * noise) & (g < r * 10 ** (-0.4 * RED_GR))
    labels, _ = ndimage.label(hit)
    size = cube[0].shape[0]
    mask = np.zeros(cube[0].shape, bool)
    y, x = np.ogrid[: mask.shape[0], : mask.shape[1]]
    for box in ndimage.find_objects(labels):
        height, width = box[0].stop - box[0].start, box[1].stop - box[1].start
        cy, cx = (box[0].start + box[0].stop - 1) / 2, (box[1].start + box[1].stop - 1) / 2
        off = np.hypot(cy - size / 2, cx - size / 2)
        if 3 <= min(height, width) and max(height, width) <= RED_WIDTH and off > RED_NUCLEUS * size:
            # The wings reach about as far again as the part over the threshold.
            mask |= (y - cy) ** 2 + (x - cx) ** 2 <= (max(height, width) + 3) ** 2
    return mask


def foreground(cube, wcs, entry):
    """What to fill before the picture's light is read."""
    bad = artefacts(cube) | red_sources(cube)
    if entry.get("starless"):
        rows, columns = np.indices(bad.shape)
        u, v = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
        bad &= (np.hypot(u, v) > INNER_DISC) | ~np.isfinite(cube[:2]).all(0)
    return bad


def write_photo_light(measured, light, edge, source):
    """A light guide as photoLight.json: a map's bytes are the guide's own."""
    rows, columns = light["rings"], light["az"]
    square = light.get("grid") == "square"
    grid = {"kind": "square", "size": columns} if square else {"kind": "polar", "columns": columns, "rings": rows, "rMin": light["rMin"]}
    # A cell's area: polar rings are even in ln radius.
    ring_area = np.ones(rows) if square else light["rMin"] ** (-2 * np.arange(rows) / rows)
    area = np.broadcast_to(ring_area[:, None], (rows, columns))
    mean = lambda values: float((np.reshape(values, (rows, columns)) * area).sum() / area.sum())
    old, young = (light[key + "Max"] * mean((np.array(light[key]) / 255) ** 2) for key in ("old", "young"))
    low, high = COLOUR_RANGE
    value = lambda v: {"value": v, "source": source}
    out = {f"maps.{key}": value(galaxyMap.stored(light[key], grid)) for key in ("old", "young", "colour")}
    out["maps.edge"] = value(edge)
    out["disc.youngShare"] = value(young / max(old + young, 1e-12))
    out["disc.gr"] = value(low + (high - low) * mean(np.array(light["colour"]) / 255))
    os.makedirs(measured, exist_ok=True)
    with open(os.path.join(measured, "photoLight.json"), "w") as handle:
        json.dump(out, handle)


def main(seed_path, raw_dir, galaxy, image_path, kind="polar"):
    square = kind == "square"
    with open(seed_path) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == galaxy)
    folder = os.path.join(raw_dir, galaxy)
    derived = os.path.join(folder, "derived")
    with fits.open(image_path, memmap=False) as hdus:
        cube = hdus[0].data.astype(np.float32)[:2]
        wcs = WCS(hdus[0].header).celestial
    scores = [step_score(np.nan_to_num(band)) for band in cube]
    print(galaxy, "step scores g r", [round(s, 1) for s in scores])
    if max(scores) > STEP_LIMIT:
        sys.exit(f"{galaxy}: rejected, a straight step edge in the cutout (score {max(scores):.1f})")
    bad = foreground(cube, wcs, entry)
    cube = [dust.fill(np.nan_to_num(band), ~bad) for band in cube]

    with open(os.path.join(derived, "column.json")) as handle:
        grid = json.load(handle)
    shape = (grid["rings"], grid["az"])
    column = np.fromfile(os.path.join(derived, "column.f32"), np.float32).reshape(shape)
    covered = np.fromfile(os.path.join(derived, "coverage.u8"), np.uint8).reshape(shape) > 0

    def column_at(x, y):
        ring = (1 - np.log(np.maximum(np.hypot(x, y), grid["rMin"])) / np.log(grid["rMin"])) * shape[0]
        turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * shape[1]
        nearest = (
            np.clip(ring.astype(int), 0, shape[0] - 1),
            np.minimum(turn.astype(int), shape[1] - 1),
        )
        return column[nearest], covered[nearest] & (np.hypot(x, y) < 1)

    # Stars at their optical size: the dust extraction halves them for the infrared.
    stars = dust.foreground_mask(dict(entry, method="optical"), folder, (2 * dust.WORK + 1,) * 2)
    kind = entry.get("type", "").split(",")[0]
    # An I0 (M82) is the exception: its lanes are real and heavy.
    irregular = ("irregular" in kind or kind.startswith("Magellanic")) and "I0" not in kind
    av = IRREGULAR_AV if irregular else dust_av(entry, grid, column, covered, cube, wcs, stars)

    if square:
        # Samples of the square over -1..1, `y` the disc's z, and the column map read at them.
        columns, rows = SQUARE, SQUARE
        side = (np.arange(SQUARE * SQUARE_SAMPLES) + 0.5) * 2 / (SQUARE * SQUARE_SAMPLES) - 1
        x, y = np.meshgrid(side, side)
        radius = np.hypot(x, y)
        column, covered = column_at(x, y)
    else:
        columns, rows = AZ, RINGS
        ring_radius = grid["rMin"] ** (1 - (np.arange(shape[0]) + 0.5) / shape[0])
        angle = (np.arange(shape[1]) + 0.5) * 2 * np.pi / shape[1]
        x, y = np.outer(ring_radius, np.cos(angle)), np.outer(ring_radius, np.sin(angle))
        radius = np.broadcast_to(ring_radius[:, None], shape)
    mean_column = column_unit(column, covered, radius)

    def sample(x, y, column, covered):
        """Dust-free g and r at disc points, and which of them are the galaxy's own light."""
        px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
        coords = np.array([py, px], np.float32)
        at = np.array([(y + 1) * dust.WORK, (x + 1) * dust.WORK], np.float32)
        good = ndimage.map_coordinates(stars.astype(np.float32), at, order=0) < 0.5
        good &= ndimage.map_coordinates(np.ones(cube[0].shape, np.float32), coords, order=0) > 0.5
        good &= ndimage.map_coordinates(bad.astype(np.float32), coords, order=0) < 0.5
        amount = column * covered / mean_column
        nucleus = np.hypot(x, y) < NUCLEUS_REACH
        amount = np.where(nucleus, np.minimum(amount, NUCLEUS_MOST), amount)
        tau_v = amount * TAU_MEAN * av / AV_FITTED
        g, r = (
            # A dust sheet inside the stars, as the renderer shows one.
            np.maximum(ndimage.map_coordinates(band, coords, order=1), 0)
            / (FRONT + (1 - FRONT) * np.exp(-band_tau * tau_v))
            for band, band_tau in zip(cube, BANDS)
        )
        return g, r, good

    g, r, good = sample(x, y, column, covered)
    disc = good & (radius < 0.8) & (r > np.percentile(r[good], 30))
    old_colour = np.percentile(g[disc] / r[disc], OLD_COLOUR)
    light = (g + r) / 2
    young = np.minimum(young_light(np.maximum(g - old_colour * r, 0), light, old_colour), 0.8 * light)

    # The bulge and the bar leave the map for 3D bodies, fitted on an even grid fine enough for
    # the nucleus.
    side = np.linspace(-1, 1, CENTRE)
    cx, cy = np.meshgrid(side, side)
    g_c, r_c, good_c = sample(cx, cy, *column_at(cx, cy))
    arcsec = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    light_c = (g_c + r_c) / 2
    old_c = light_c - young_light(np.maximum(g_c - old_colour * r_c, 0), light_c, old_colour)
    disc_kpc = np.radians(arcsec / 3600) * entry["distanceMpc"] * 1000
    if square:
        # A disc without a centre: a fitted bulge would dig a hole in it.
        bulge, bar, taken = {"share": 0, "flattening": 0.6, "shells": []}, None, np.zeros_like(cx)
    else:
        bulge, bar, taken = split_galaxy_centre(
            cx, cy, old_c, good_c, dust.map_inclination(entry), PSF_ARCSEC / arcsec, disc_kpc
        )
    at = np.array([(y + 1) / 2 * (CENTRE - 1), (x + 1) / 2 * (CENTRE - 1)])
    light = np.maximum(light - ndimage.map_coordinates(taken, at, order=1), 0)
    young = np.minimum(young, 0.8 * light)

    def gr_over(pick):
        pick = pick & good_c
        ratio = np.median(g_c[pick]) / max(np.median(r_c[pick]), 1e-9)
        return round(float(-2.5 * np.log10(max(ratio, 1e-6))), 3)

    reach = np.hypot(cx, cy)
    bulge["shells"] = [
        [sigma, share, gr_over((reach > 0.6 * sigma) & (reach < 1.6 * max(sigma, 0.006)))]
        for sigma, share in bulge["shells"]
    ]
    if bar:
        along = cx * np.cos(bar["angle"]) + cy * np.sin(bar["angle"])
        bar["gr"] = gr_over((np.abs(along) < bar["length"]) & (reach < bar["length"]) & (taken > 0))

    def cells(image):
        height, width = image.shape[0] // rows, image.shape[1] // columns
        split = lambda a: a.reshape(rows, height, columns, width).sum((1, 3))
        count = split(good.astype(np.float32))
        mean = split(np.where(good, image, 0)) / np.maximum(count, 1)
        kept = count > 0.3 * height * width
        # A cell lost to a star or the image edge: its neighbours on a square, whose rows cross
        # dark sky, and its ring's median on polar rings.
        if square:
            return dust.fill(mean, kept)
        fill = np.nan_to_num(np.nanmedian(np.where(count > 0, mean, np.nan), axis=1))
        return np.where(kept, mean, fill[:, None])

    def encode(values):
        top = float(values.max())
        return galaxyMap.light_codes(values / top).ravel().tolist(), top

    young_cells = cells(young)
    young_bytes, young_max = encode(young_cells)
    old_bytes, old_max = encode(np.maximum(cells(light) - young_cells, 0))
    g_cells, r_cells = cells(g), cells(r)
    colour = -2.5 * np.log10(np.maximum(g_cells, 1e-6) / np.maximum(r_cells, 1e-6))
    low, high = COLOUR_RANGE
    out = {
        "colour": np.round(255 * np.clip((colour - low) / (high - low), 0, 1)).astype(int).ravel().tolist(),
        **({"grid": "square"} if square else {}),
        "az": columns,
        "rings": rows,
        "rMin": grid["rMin"],
        "dustAv": round(av, 3),
        "youngMax": young_max,
        "young": young_bytes,
        "oldMax": old_max,
        "old": old_bytes,
        "bulge": bulge,
        **({"bar": bar} if bar else {}),
    }
    with open(os.path.join(derived, "light.json"), "w") as handle:
        json.dump(out, handle)
    source = {"kind": "measured", "from": f"{os.path.basename(image_path)}, Legacy Surveys g,r"}
    # A cut picture's disc goes on past it: LIGHT_MAP_MEASURED_TO of lightMap.constants.ts.
    write_photo_light(os.path.join(folder, "measured"), out, {"radius": 0.92, "beyond": "continues"}, source)
    print(galaxy, "bulge", {k: bulge[k] for k in ("share", "sersic", "flattening", "clipped") if k in bulge})
    print(galaxy, "bar", {k: bar[k] for k in ("share", "angle", "length")} if bar else None)
    print(galaxy, "old colour g/r", round(float(old_colour), 2), "masked", round(float(bad.mean()), 3), "A_V", round(av, 2))


if __name__ == "__main__":
    main(*sys.argv[1:6])
