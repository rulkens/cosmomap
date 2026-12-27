#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
buildSharpLight.py: a full-extent galaxy's light guide again, sharp, with the bulge and bar split
from the disc at sizes that are stated (the bar's by the owner, else published; the bulge no larger
than the owner's outline) and only their light and profile fitted. Rewrites a preset's `lightGuide`, keeping its amounts.
Usage: uv run --script buildSharpLight.py <extentDir> <dustDir> <outDir> <structuresDir> <s4gFeatures.tsv> <id>...
`<extentDir>/<id>` is buildFullExtentMaps.py's folder; `<dustDir>` holds presets/ and */measured/.
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import extractGalaxyDust as dust  # noqa: E402
import extractGalaxyLight as light  # noqa: E402
import galaxyMap  # noqa: E402
from splitGalaxyCentre import (  # noqa: E402
    BAR_SHAPE,
    RE_MAX_KPC,
    bulge_of,
    bulge_shells,
    drawn_bulge,
    under_light,
)
from splitYoung import young_light  # noqa: E402

# Source cutouts hold about 520 pixels a full radius, so this square loses nothing.
SIDE = 1024
# Near-square cells at half the radius, finer than the renderer's 512-texel light map.
DEFAULT_RINGS, R_MIN = 384, 0.02
COLUMNS, RINGS = 2 * DEFAULT_RINGS, DEFAULT_RINGS
SUPERSAMPLE = 3
# A bar holding less of the light than this is none.
BAR_LEAST = 0.005
# Half-angle of the sectors beside the bar that give the disc's level at each radius.
BESIDE = np.radians(35)
# Radii over which the disc's ring-by-ring light passes from the photo's to the guide's: beyond
# them the guide was fitted through renders, and no bulge or bar reaches.
AS_TODAY = (0.3, 0.55)
# The sky is read this far out. Light fainter than the pedestal found there is mostly grain, and is
# read smoothed over GRAIN_SIGMA pixels.
SKY_FROM, GRAIN_SIGMA = 1.1, SIDE / 200
# Light LOST_GRAINS of grain under the sky it sits in is no light at all: the survey's sky fit took
# it, or the picture ends there. There, LOST_REACH further (disc radii) and softly, past the second
# of FALLOFF_FROM and ramping in from the first, no point is darker than FALLOFF_SHARE of its
# surroundings (a blur of FALLOFF_BLUR radii) or of the disc's own exponential, fitted over
# FALLOFF_FIT.
LOST_GRAINS, LOST_REACH, LOST_SOFT = 3, 0.1, 0.05
FALLOFF_FROM, FALLOFF_BLUR, FALLOFF_SHARE, FALLOFF_FIT = (0.55, 0.8), 0.12, 0.35, (0.35, 0.75)


def grid(side):
    at = (np.arange(side) + 0.5) * 2 / side - 1
    x, y = np.meshgrid(at, at)
    return x, y


def published_bar(features, name):
    """S4G's bar: sky position angle and the deprojected axis ratio, or None."""
    key = name.replace(" ", "").upper()
    with open(features) as handle:
        for line in handle:
            row = line.rstrip("\n").split("\t")
            if len(row) > 10 and row[1].strip().upper() == key and row[3].strip() == "bar":
                ell = row[10].strip() or row[6].strip()
                return float(row[5]), 1 - float(ell) if ell else 0.35
    return None


def disc_angle(entry, sky_pa):
    """The disc-plane angle that projects to a sky position angle."""
    turn = np.radians(sky_pa - entry["positionAngleDeg"])
    return float(np.arctan2(-np.sin(turn) / np.cos(dust.map_inclination(entry)), np.cos(turn)))


def stated_geometry(entry, preset_bar, structures, shape_path, features, radius_kpc):
    """(bar (length, sigma across, angle, from) or None, largest bulge effective radius or None)."""
    galaxy = entry["id"]
    bar, re = None, None
    path = os.path.join(structures, f"full-{galaxy}.json")
    owner = None
    if os.path.exists(path):
        with open(path) as handle:
            owner = json.load(handle)
    for outline in (owner or {}).get("centre") or []:
        a, b, angle = outline["a"], outline["b"], outline["angle"]
        # `centreParts`: narrower than 0.6 of its length is a bar.
        if b / a < 0.6:
            bar = (a, b / 2, angle, "owner")
        else:
            re = float(np.sqrt(a * b) / 2)
    approved = owner and owner.get("done") and "centre" not in owner
    if not bar and approved and preset_bar:
        widest = max(blob[2] for blob in preset_bar["blobs"])
        bar = (preset_bar["length"], widest, preset_bar["angle"], "approved fit")
    if not bar:
        with open(shape_path) as handle:
            stated = json.load(handle).get("bar.length")
        found = published_bar(features, entry["galaxy"])
        if stated and stated["source"]["kind"] == "published" and found:
            length = stated["value"] / radius_kpc
            ratio = float(np.clip(found[1], 0.2, 0.6))
            bar = (length, length * ratio / 2, disc_angle(entry, found[0]), "published")
    return bar, re


def bar_density(x, y, length, across, angle):
    """The renderer's bar seen face-on, light 1, and its blobs."""
    u = x * np.cos(angle) + y * np.sin(angle)
    v = -x * np.sin(angle) + y * np.cos(angle)
    blobs = [
        (side * offset * length, along * length, across, pole * across, weight)
        for offset, along, pole, weight in BAR_SHAPE
        for side in ((1, -1) if offset else (1,))
    ]
    total = sum(blob[4] for blob in blobs)
    density = sum(
        weight * np.exp(-0.5 * (((u - at) / su) ** 2 + (v / sv) ** 2)) / (2 * np.pi * su * sv)
        for at, su, sv, _, weight in blobs
    ) / total
    return density, u, v, [[*blob[:4], blob[4] / total] for blob in blobs]


def beside_level(values, radius, away):
    """Per pixel, the median of `values` beside the bar at that radius."""
    edges = np.r_[0, np.geomspace(0.01, 1.5, 60)]
    middle, level = [], []
    for low, high in zip(edges[:-1], edges[1:]):
        pick = (radius >= low) & (radius < high) & away
        if pick.sum() > 3:
            middle.append((low + high) / 2)
            level.append(np.median(values[pick]))
    return np.interp(radius, middle, level)


def split(total, x, y, bar, re, entry, radius_kpc, psf):
    """The bulge's and bar's guide records and the light each takes out of `total`."""
    radius = np.hypot(x, y)
    disc = radius < 1
    everything = float(total[disc].sum())

    bar_model, record = np.zeros_like(total), None
    if bar:
        length, across, angle, origin = bar
        density, u, v, blobs = bar_density(x, y, length, across, angle)
        away = np.abs(np.abs(np.angle(np.exp(1j * (np.arctan2(y, x) - angle)))) - np.pi / 2) < BESIDE
        contrast = density - beside_level(density, radius, away)
        fit = (np.abs(u) < 1.1 * length) & (np.abs(v) < 2.5 * across)
        excess = total - beside_level(total, radius, away)
        flux = max(float((excess[fit] * contrast[fit]).sum() / (contrast[fit] ** 2).sum()), 0)
        # The least squares are led by the nucleus: along the bar the light may hold far less.
        bar_model = under_light(total, True, flux * density)[0]

    rest = total - bar_model
    inclination = dust.map_inclination(entry)
    step = 2
    fit, flattening, _ = bulge_of(
        x[::step, ::step], y[::step, ::step], rest[::step, ::step], disc[::step, ::step],
        inclination, psf, re or RE_MAX_KPC / radius_kpc,
    )
    sky_q = np.hypot(np.cos(inclination), flattening * np.sin(inclination))
    sky_radius = np.hypot(x, y * np.cos(inclination) / sky_q)
    shells = bulge_shells(fit, psf)
    bulge_model, bar_model = under_light(total, True, drawn_bulge(sky_radius, shells, fit), bar_model)

    shares = [float(m[disc].sum()) / everything for m in (bulge_model, bar_model)]
    bulge = {
        "share": shares[0],
        "flattening": flattening,
        "shells": shells,
        "sersic": [fit["re"], fit["n"]],
    }
    taken = bulge_model + bar_model
    if bar and shares[1] > BAR_LEAST:
        record = {"share": shares[1], "angle": angle, "length": length, "blobs": blobs, "from": origin}
    else:
        taken = bulge_model
    return bulge, record, taken


def polar(square):
    """Each polar cell as the mean of points spread over it."""
    k = (np.arange(RINGS * SUPERSAMPLE) + 0.5) / (RINGS * SUPERSAMPLE)
    r = R_MIN ** (1 - k)
    t = (np.arange(COLUMNS * SUPERSAMPLE) + 0.5) * 2 * np.pi / (COLUMNS * SUPERSAMPLE)
    at = [(np.outer(r, np.sin(t)) + 1) * SIDE / 2 - 0.5, (np.outer(r, np.cos(t)) + 1) * SIDE / 2 - 0.5]
    points = ndimage.map_coordinates(square, at, order=1, mode="nearest")
    return points.reshape(RINGS, SUPERSAMPLE, COLUMNS, SUPERSAMPLE).mean((1, 3))


def area_mean(values, rings, r_min):
    area = r_min ** (-2 * np.arange(rings) / rings)
    return float((values * area[:, None]).sum() / (area.sum() * values.shape[1]))


def calm_sky(band, radius):
    """A cutout's sky is known only to within the pedestal left around the disc, which is taken off
    every pixel. Nothing is lifted to its ring's level: arms fill much of a ring, so that lit the
    empty gaps beside them with a flat disc, stepped by the map's bytes."""
    pedestal = max(float(np.median(band[radius > SKY_FROM])), 1e-9)
    smooth = ndimage.gaussian_filter(band, GRAIN_SIGMA)
    calm = smooth + np.clip(smooth / pedestal - 1, 0, 1) * (band - smooth) - pedestal
    # The survey's sky fit digs holes into some discs. They are filled to the level of the ring's
    # darker quarter, which is nothing where a quarter of the ring is empty sky, and never past half
    # the pedestal, or dark lanes well inside the disc would be flattened into rings.
    edges = np.linspace(0, float(radius.max()), 97)
    middle = (edges[:-1] + edges[1:]) / 2
    low = ndimage.labeled_comprehension(
        band, np.digitize(radius, edges[1:-1]), np.arange(96), lambda v: np.percentile(v, 25), float, 0
    )
    floor = np.interp(radius, middle, ndimage.gaussian_filter1d(low, 2, mode="nearest")) - pedestal
    return np.maximum(calm, np.clip(floor, 0, pedestal / 2)).astype(np.float32)


def sky_lost(light, radius):
    """0 to 1 over a square with the disc of radius 1 in it: how far the sky there is lost. `light`
    is the cutout's own, negatives and all; real gaps between arms never go under their sky."""
    side = light.shape[0]
    smooth = ndimage.gaussian_filter(light, side / 200)
    grain = 1.4826 * np.median(np.abs(smooth - ndimage.median_filter(smooth, side // 64 | 1))[radius > 0.9])
    sky = max(float(np.median(smooth[radius > SKY_FROM])), 0)
    patches, _ = ndimage.label((smooth < sky - LOST_GRAINS * grain) & (radius < 1))
    big = np.bincount(patches.ravel()) > side**2 * 0.001
    big[0] = False
    if not big.any():
        return np.zeros_like(light)
    reach = ndimage.binary_dilation(big[patches], iterations=max(round(LOST_REACH * side / 2), 1))
    return np.clip(2 * ndimage.gaussian_filter(reach.astype(np.float32), LOST_SOFT * side / 2), 0, 1)


def on_falloff(band, radius, lost):
    """Where the sky is `lost` the outer disc's light hands over to what is around it and to the
    disc's own fall-off, so no box edge is left. Nothing is dimmed."""
    if not lost.any():
        return band
    edges = np.linspace(*FALLOFF_FIT, 17)
    level = [np.median(band[(radius >= a) & (radius < b)]) for a, b in zip(edges[:-1], edges[1:])]
    if min(level) <= 0:
        return band
    slope, at_zero = np.polyfit((edges[:-1] + edges[1:]) / 2, np.log(level), 1)
    step = np.clip((radius - FALLOFF_FROM[0]) / (FALLOFF_FROM[1] - FALLOFF_FROM[0]), 0, 1)
    around = ndimage.gaussian_filter(band, FALLOFF_BLUR * band.shape[0] / 2, mode="nearest")
    floor = FALLOFF_SHARE * np.maximum(around, np.exp(at_zero + min(slope, 0) * radius))
    return np.maximum(band, lost * step * step * (3 - 2 * step) * floor).astype(band.dtype)


def starless_mask(cube, wcs, entry):
    """What to fill in `starless.fits`: its stars are out, so the inner disc is not searched again,
    where dust lanes pass for red sources."""
    return light.foreground(cube, wcs, dict(entry, starless=True))


def old_amounts(guide):
    """The young share of the disc's light and its mean g-r, as the guide states them."""
    shape = (guide["rings"], guide["az"])
    mean = lambda key: area_mean((np.array(guide[key]).reshape(shape) / 255) ** 2, shape[0], guide["rMin"])
    young, old = guide["youngMax"] * mean("young"), guide["oldMax"] * mean("old")
    low, high = light.COLOUR_RANGE
    colour = low + (high - low) * area_mean(np.array(guide["colour"]).reshape(shape) / 255, shape[0], guide["rMin"])
    return young / (young + old), colour


def keep_profile(values, guide, key, amount, today):
    """`values` with `guide`'s ring-by-ring light outside the centre. `amount` and `today` are this
    map's share of the new disc, as a whole and as the guide's profile would give it."""
    r = R_MIN ** (1 - (np.arange(RINGS) + 0.5) / RINGS)
    old = (np.array(guide[key]).reshape(guide["rings"], guide["az"]) / 255) ** 2
    old_r = guide["rMin"] ** (1 - (np.arange(guide["rings"]) + 0.5) / guide["rings"])
    target = today * np.interp(np.log(r), np.log(old_r), old.mean(1)) / area_mean(old, guide["rings"], guide["rMin"])
    new = amount * values.mean(1) / area_mean(values, RINGS, R_MIN)
    soft = lambda a: ndimage.gaussian_filter1d(a, RINGS / 40, mode="nearest")
    gain = np.clip(soft(target) / np.maximum(soft(new), 1e-9), 0.2, 6)
    step = np.clip((r - AS_TODAY[0]) / (AS_TODAY[1] - AS_TODAY[0]), 0, 1)
    step = step * step * (3 - 2 * step)
    total = lambda a: float((a * r**2).sum() / (r**2).sum())
    # The inner disc takes one factor, so that the map keeps its whole amount.
    inner = max((amount - total(step * gain * new)) / max(total((1 - step) * new), 1e-12), 0.1)
    return values * (inner + (gain - inner) * step)[:, None]


def regrid(values, shape):
    values = np.array(values, np.float32).reshape(shape)
    rows = (np.arange(RINGS) + 0.5) / RINGS * shape[0] - 0.5
    columns = (np.arange(COLUMNS) + 0.5) / COLUMNS * shape[1] - 0.5
    return ndimage.map_coordinates(values, np.meshgrid(rows, columns, indexing="ij"), order=1, mode="grid-wrap")


def build(extent, dust_dir, structures, features, galaxy):
    with open(os.path.join(extent, galaxy, "seed.json")) as handle:
        entry = json.load(handle)[0]
    with open(os.path.join(dust_dir, "presets", galaxy + ".json")) as handle:
        preset = json.load(handle)
    guide = preset["f"]["lightGuide"]
    # A picture that carries finer cells says so in its seed entry.
    global COLUMNS, RINGS
    RINGS = entry.get("mapRings", DEFAULT_RINGS)
    COLUMNS = 2 * RINGS
    derived = os.path.join(extent, galaxy, "derived")
    with fits.open(os.path.join(derived, "starless.fits"), memmap=False) as hdus:
        cube = hdus[0].data.astype(np.float32)[:2]
        wcs = WCS(hdus[0].header).celestial
    bad = starless_mask(cube, wcs, entry)
    cube = [dust.fill(np.nan_to_num(band), ~bad) for band in cube]
    x, y = grid(SIDE)
    radius = np.hypot(x, y)
    px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    # The light is the photo over what the renderer's dust lets through (bench `transmit`), so
    # that drawn with its dust it is the photo. Before the first measurement it is the photo.
    through = os.path.join(derived, "transmission.f32")
    transmitted = np.ones((2, RINGS, COLUMNS), np.float32)
    measured = os.path.exists(through)
    if measured:
        # Bench `transmit` writes its own polar grid, twice as many columns as rings.
        stored = np.fromfile(through, np.float32)
        rings = int(round((stored.size / 4) ** 0.5))
        transmitted = ndimage.zoom(
            stored.reshape(2, rings, 2 * rings), (1, RINGS / rings, RINGS / rings), order=1, mode="grid-wrap", grid_mode=True
        ).astype(np.float32)
    ring = RINGS * (1 - np.log(np.maximum(radius, R_MIN)) / np.log(R_MIN)) - 0.5
    turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * COLUMNS - 0.5
    cells = [np.clip(ring, 0, RINGS - 1), turn]
    sampled = [ndimage.map_coordinates(band, np.array([py, px], np.float32), order=1) for band in cube]
    lost = sky_lost((sampled[0] + sampled[1]) / 2, radius)
    g, r = (
        (np.maximum(band, 0) / ndimage.map_coordinates(t, cells, order=1, mode="grid-wrap")).astype(np.float32)
        for band, t in zip(sampled, transmitted)
    )
    pedestal = max(float(np.median((g + r)[radius > SKY_FROM])) / 2, 1e-9)
    g, r = (on_falloff(calm_sky(band, radius), radius, lost) for band in (g, r))
    # What the last round trip drew too faint or too bright, ring by ring.
    radial = os.path.join(derived, "radial.json")
    if os.path.exists(radial):
        with open(radial) as handle:
            curve = json.load(handle)
        factor = np.interp(radius, curve["radius"], curve["factor"]).astype(np.float32)
        g, r = g * factor, r * factor
    through_g, through_r = (
        ndimage.map_coordinates(t, cells, order=1, mode="grid-wrap") for t in transmitted
    )

    inside = (radius < 0.8) & (r > np.percentile(r[radius < 0.8], 30))
    old_colour = np.percentile(g[inside] / r[inside], light.OLD_COLOUR)
    total = (g + r) / 2
    young = np.maximum(g - old_colour * r, 0) / 2
    # A difference of two faint bands is mostly grain: there, read it over the neighbourhood, but
    # leave every point that stands clear of the grain (the knots) as it is.
    sky = 1.4826 * np.median(np.abs(young - ndimage.median_filter(young, 3))[radius > 0.9])
    clear = np.clip(total / (12 * sky + 1e-9) - 0.25, 0, 1)
    smooth = ndimage.gaussian_filter(ndimage.median_filter(young, 5), SIDE / 300)
    knot = ndimage.gaussian_filter(young, 1) - smooth > 3 * sky
    clear = np.maximum(clear, ndimage.gaussian_filter(knot.astype(np.float32), 1))
    young = clear * young + (1 - clear) * smooth
    print(galaxy, "sky lost", round(float(lost[radius < 1].mean()), 3))
    # The starlight keeps its outer disc whole, as the renderer fades it past the radius itself; young
    # light, a difference that noise biases upward, gives up its pedestal and fades smoothly.
    ramp = lambda start, end: np.clip((end - radius) / (end - start), 0, 1)
    fade = lambda start, end: ramp(start, end) ** 2 * (3 - 2 * ramp(start, end))
    ring_out = (radius > 0.9) & (radius < 0.99)
    young = (np.maximum(young - np.median(young[ring_out]), 0) * fade(0.7, 0.98)).astype(np.float32)
    total = total.astype(np.float32)
    # So far half the excess of g over the old colour, which is what the grain was weighed in.
    young = young_light(2 * young, total, old_colour).astype(np.float32)
    print(galaxy, "young in the source", round(float(young[radius < 1].sum() / total[radius < 1].sum()), 3))
    # The light before dust over what is seen of it: the galaxy's luminosity is what is seen.
    seen = total * (g * through_g + r * through_r) / np.maximum(g + r, 1e-12)
    dimming = float(total[radius < 1].sum() / max(seen[radius < 1].sum(), 1e-12))

    arcsec = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    radius_kpc = np.radians(arcsec / 3600) * entry["distanceMpc"] * 1000
    bar, re = stated_geometry(
        entry, guide.get("bar"), structures,
        os.path.join(dust_dir, galaxy, "measured", "shape.json"), features, radius_kpc,
    )
    bulge, record, taken = split(total, x, y, bar, re, entry, radius_kpc, light.PSF_ARCSEC / arcsec)

    rest = np.maximum(total - taken, 0)
    young = np.minimum(young, 0.8 * rest)
    old = rest - young
    # A dim cell's g-r is sky noise: beyond the inner disc take it from the neighbourhood's sums.
    soft = lambda a: ndimage.gaussian_filter(a, SIDE / 200)
    gr = lambda a, b: -2.5 * np.log10(np.maximum(a, 1e-12) / np.maximum(b, 1e-12))
    colour = clear * gr(ndimage.gaussian_filter(g, 0.8), ndimage.gaussian_filter(r, 0.8)) + (1 - clear) * gr(soft(g), soft(r))
    # The faintest rings' colour is the pedestal's error: it passes to that of the disc inside them.
    within = float(np.median(colour[(radius > 0.45) & (radius < 0.65)]))
    # Light fainter than that pedestal has no colour of its own either.
    colour = within + (colour - within) * fade(0.65, 0.95) * np.clip(soft((g + r) / 2) / pedestal, 0, 1)
    low, high = light.COLOUR_RANGE

    def gr_over(pick):
        ratio = np.median(g[pick]) / max(np.median(r[pick]), 1e-9)
        return round(float(-2.5 * np.log10(max(ratio, 1e-6))), 3)

    bulge["shells"] = [
        [sigma, part, gr_over((radius > 0.6 * sigma) & (radius < 1.6 * max(sigma, 0.006)))]
        for sigma, part in bulge["shells"]
    ]
    if record:
        along = x * np.cos(record["angle"]) + y * np.sin(record["angle"])
        record["gr"] = gr_over((np.abs(along) < record["length"]) & (radius < record["length"]) & (taken > 0))

    young_share, mean_gr = old_amounts(guide)
    disc_before = 1 - guide.get("bulge", {}).get("share", 0) - guide.get("bar", {}).get("share", 0)
    disc_after = 1 - bulge["share"] - (record["share"] if record else 0)
    carried = disc_before / disc_after
    young_today, old_today = young_share * carried, (1 - young_share) * carried
    young_share = min(young_today, 0.95)

    amounts = {"young": (young_share, young_today), "old": (1 - young_share, old_today)}
    maps = {key: polar(values) for key, values in (("young", young), ("old", old))}
    tone = np.clip(polar(colour), low, high)
    if measured:
        # Photo over transmission: its own amounts, ring by ring, and its own colour, or the dust
        # does not give the photo back.
        young_share = float(young[radius < 1].sum() / rest[radius < 1].sum())
        mean_gr = area_mean(tone, RINGS, R_MIN)
    else:
        maps = {key: keep_profile(values, guide, key, *amounts[key]) for key, values in maps.items()}
        tone = np.clip(tone + mean_gr - area_mean(tone, RINGS, R_MIN), low, high)
    # The renderer scales a guide's shells by the preset's knob over this: equal, so they stay.
    bulge["bulgeSize"] = preset["p"]["shared"].get("bulgeSize")
    out = dict(guide, az=COLUMNS, rings=RINGS, rMin=R_MIN, bulge=bulge)
    for key, values in maps.items():
        top = float(values.max())
        coded = galaxyMap.light_codes(values / top)
        out[key] = coded.ravel().tolist()
        mean = area_mean((coded / 255) ** 2, RINGS, R_MIN)
        wanted = young_share if key == "young" else 1 - young_share
        out[key + "Max"] = wanted / max(mean, 1e-12)
    out["colour"] = np.round(255 * (tone - low) / (high - low)).astype(int).ravel().tolist()
    if "ha" in guide:
        out["ha"] = np.round(regrid(guide["ha"], (guide["rings"], guide["az"]))).astype(int).ravel().tolist()
    out.pop("bar", None)
    if record:
        # The renderer scales a guide's bar by the preset's knob over this: equal, so it stays.
        out["bar"] = dict(record, barStrength=preset["p"]["shared"].get("barStrength", 0))
    if measured:
        out["dimming"] = round(dimming, 4)
    preset["f"]["lightGuide"] = out
    print(
        galaxy,
        "bulge", round(bulge["share"], 3), "re", round(bulge["sersic"][0], 4), "n", round(bulge["sersic"][1], 2),
        f"within {re:.4f}" if re else "free",
        "| bar", (round(record["share"], 3), round(record["length"], 3), record["from"]) if record else
        (("stated, no light", bar[3]) if bar else None),
        "| young share", round(young_share, 3), "g-r", round(mean_gr, 3),
        flush=True,
    )
    return preset


def main(extent, dust_dir, out, structures, features, *ids):
    os.makedirs(out, exist_ok=True)
    for galaxy in ids:
        preset = build(extent, dust_dir, structures, features, galaxy)
        with open(os.path.join(out, galaxy + ".json"), "w") as handle:
            json.dump(preset, handle)


if __name__ == "__main__":
    main(*sys.argv[1:])
