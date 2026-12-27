#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
laneTargets.py: one galaxy's dust target for training, over its full disc: optical lanes, with the
JWST column's fine structure where it exists. See ../README.md for inputs, outputs and limits.
Usage: uv run --script laneTargets.py <wideSeed.json> <derivedDir> <outDir> [--guide <preset> <scale>]
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import extractGalaxyDust as dust  # noqa: E402
from laneMeasure import FAINT, Grid, blur, lanes  # noqa: E402

RINGS, AZ, R_MIN = 512, 1536, 0.02
SHARP = 1  # `source.u8` of buildFullExtentMaps.py: the JWST footprint
OPTICAL, JWST, BOTH = 1, 2, 3
BAND_DIM = np.array([0.87, 0.98, 1.17])  # dimming of r, g, b per unit of the target
MOST = 3.0
RIM = (0.85, 0.92)
# Lane depth is read on the renderer's face-on frame: 1000 px over the disc.
FRAME = 1000
# g-r to linear rgb, as the renderer colours starlight, so the lit model reads like a render.
RAMP = np.array(
    [[0.1, 0.5, 0.68, 1], [0.35, 0.8, 0.88, 1], [0.55, 1, 0.91, 0.78],
     [0.75, 1, 0.79, 0.54], [1.05, 1, 0.66, 0.38]]
)  # fmt: skip
Y = np.array([0.2126, 0.7152, 0.0722])


def polar_to_grid(grid, values, order=1, r_min=R_MIN, reach=1.0):
    """A polar log-radius map on the grid; `reach` is its radius 1 in the grid's disc radii."""
    rings, turns = values.shape
    radius = grid.radius / reach
    ring = (1 - np.log(np.maximum(radius, r_min)) / np.log(r_min)) * rings - 0.5
    turn = np.mod(np.arctan2(grid.z, grid.x), 2 * np.pi) / (2 * np.pi) * turns - 0.5
    at = [np.clip(ring, 0, rings - 1), turn]
    sampled = nd.map_coordinates(values.astype(np.float32), at, order=order, mode="grid-wrap")
    return sampled * (radius < 1)


def grid_to_polar(grid, values, order=1):
    radius = R_MIN ** (1 - (np.arange(RINGS) + 0.5) / RINGS)
    angle = (np.arange(AZ) + 0.5) * 2 * np.pi / AZ
    x, z = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
    at = [(z + 1) * grid.n / 2 - 0.5, (x + 1) * grid.n / 2 - 0.5]
    return nd.map_coordinates(values.astype(np.float32), at, order=order)


def photo_on_disc(grid, entry, derived):
    """g and r on the face-on grid, where they are the galaxy's, what a companion covers, and
    `FAINT` in flux per cutout pixel."""
    with fits.open(os.path.join(derived, "starless.fits"), memmap=False) as handle:
        cube = handle[0].data[:2].astype(np.float32)
        wcs = WCS(handle[0].header).celestial
    # starless.fits floors an over-subtracted sky, which leaves a step that reads as a lane. The
    # lower of it and the cutout keeps its filled stars without the floor.
    with fits.open(os.path.join(derived, os.pardir, "light.fits"), memmap=False) as handle:
        cube = np.fmin(cube, handle[0].data[:2].astype(np.float32))
    px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, grid.x, grid.z))
    at = np.array([py, px], np.float32)
    g, r = (nd.map_coordinates(np.nan_to_num(band), at, order=1) for band in cube)
    inside = nd.map_coordinates(np.ones(cube[0].shape, np.float32), at, order=0) > 0.5
    valid = (grid.radius < 1) & inside & np.isfinite(g)
    cut = np.zeros_like(valid)
    for x, z, reach in entry.get("maskDisc") or []:
        cut |= np.hypot(grid.x - x, grid.z - z) < reach
    arcsec = float(np.mean(np.abs(wcs.proj_plane_pixel_scales()[0].value))) * 3600
    return g, r, valid & ~cut, cut, FAINT * arcsec**2


def gr_of(g, r, sigma):
    g, r = (np.maximum(nd.gaussian_filter(v, sigma), 1e-4) for v in (g, r))
    return -2.5 * np.log10(g / r)


def rgb_of(lum, gr):
    tint = np.stack([np.interp(gr, RAMP[:, 0], RAMP[:, i]) for i in (1, 2, 3)], -1)
    return tint / (tint @ Y)[..., None] * lum[..., None]


class LaneDepth:
    """Mean ln depth of narrow valleys on and beside the arms, which the photo picks."""

    def __init__(self, photo, lit_enough):
        side = (np.arange(FRAME) + 0.5) * 2 / FRAME - 1
        radius = np.hypot(*np.meshgrid(side, side))
        self.good = radius < 0.9
        smooth = blur(self.resize(photo), 7, self.good)
        arm = np.zeros_like(self.good)
        for inner in np.arange(0.25, 0.8, 0.025):
            ring = (radius >= inner) & (radius < inner + 0.025)
            arm |= ring & (smooth > np.percentile(smooth[ring], 75))
        self.near = nd.binary_dilation(arm, iterations=12) & self.good
        self.near &= self.resize(lit_enough) > 0.5

    def resize(self, value):
        image = Image.fromarray(value.astype(np.float32))
        return np.asarray(image.resize((FRAME, FRAME), Image.BOX))

    def __call__(self, lum):
        smooth = np.maximum(blur(self.resize(lum), 1.5, self.good), 1e-5)
        return float(np.log(nd.grey_closing(smooth, size=(25, 25)) / smooth)[self.near].mean())


def scale_to(depth, base, amount, wanted):
    """The amount's one factor: the lit smooth model's lane depth equals the photo's."""
    low, high = 0.0, 12.0
    for _ in range(14):
        mid = (low + high) / 2
        lit = base * np.exp(-np.minimum(mid * amount, MOST)[..., None] * BAND_DIM)
        low, high = (mid, high) if depth(lit @ Y) < wanted else (low, mid)
    return (low + high) / 2


def build(seed_path, derived, out, guide=None):
    with open(seed_path) as handle:
        entry = json.load(handle)[0]
    radius_kpc = np.radians(entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 3600)
    radius_kpc *= entry["distanceMpc"] * 1000
    grid = Grid(radius_kpc)
    g, r, valid, cut, faint = photo_on_disc(grid, entry, derived)
    found = lanes(grid, g, r, valid, faint)
    optical, odds, seen = found["amount"], found["odds"], found["seen"]

    column = np.fromfile(os.path.join(derived, "column.f32"), np.float32).reshape(RINGS, AZ)
    source = np.fromfile(os.path.join(derived, "source.u8"), np.uint8).reshape(RINGS, AZ)
    sharp = nd.binary_fill_holes(polar_to_grid(grid, source == SHARP, 0) > 0.5)
    jwst = polar_to_grid(grid, np.nan_to_num(column)) * sharp
    lane = found["lane"]
    # 7.7 um also glows from star-forming knots: held down where the optical is blue and unreddened.
    glow = blur(found["knot"].astype(np.float32), grid.px(2), valid)
    jwst *= 1 - 0.8 * np.clip(glow * (nd.gaussian_filter(optical, grid.px(3)) < lane), 0, 1)
    # 0 at the footprint's edge, 1 a twentieth of its size inside, so no outline is left.
    depth_in = nd.distance_transform_edt(sharp)
    step = max(1.0, 0.05 * np.sqrt(sharp.sum() / np.pi))
    inward = np.clip(depth_in / step, 0, 1)
    core = valid & (inward == 1) & (seen > 0.5)
    both = np.zeros_like(valid)
    amount = optical
    if core.sum() > 500:
        # Its diffuse glow is no lane. What is left keeps its texture, and its strongest lanes are
        # as strong as the optical's over the same cells.
        lanes_only = np.maximum(jwst - np.percentile(jwst[core], 30), 0)
        agree = np.clip(nd.gaussian_filter((optical > lane).astype(np.float32), grid.px(4)) * 2.5, 0, 1)
        units = np.percentile(optical[core], 98) / max(np.percentile(lanes_only[core], 98), 1e-9)
        mixed = lanes_only * units * (0.5 + 0.5 * agree) + 0.5 * optical
        amount = optical + inward * (mixed - optical) * sharp
        both = sharp & (optical > lane)

    reach = max(1, round(grid.px(12)))
    near_cut = nd.binary_dilation(cut, iterations=reach) if cut.any() else cut
    fade = np.clip((RIM[1] - grid.radius) / (RIM[1] - RIM[0]), 0, 1)
    fade = np.where(near_cut | ~valid, 0, fade)
    amount = np.where(fade > 0, amount, 0)
    codes = np.where(fade == 0, 0, np.where(sharp, np.where(both, BOTH, JWST), OPTICAL))
    # How far a cell's value can be trusted. A lane-free optical cell says little: the optical
    # misses most lanes of a galaxy with weak dust.
    sure = np.where(optical > 0, 0.4 + 0.6 * odds, 0.2) * seen
    sure = np.where(codes == BOTH, 0.6 + 0.4 * odds, sure)
    sure = np.where(codes == JWST, 0.45, sure) * fade * np.where(sharp, inward, 1)

    g_show, r_show = np.where(valid, g, 0), np.where(valid, r, 0)
    photo = rgb_of((g_show + r_show) / 2, gr_of(g_show, r_show, grid.px(1)))
    depth = LaneDepth(photo @ Y, seen > 0.5)
    smooth = blur(found["env"], grid.px(8), valid) * valid
    base = rgb_of(smooth, found["ref"])
    # Matched on the knot-filled light: a gap between young clumps is not a lane.
    wanted, bare = depth(np.where(valid, found["filled"], 0)), depth(base @ Y)
    scale = scale_to(depth, base, amount, wanted)
    target = np.minimum(scale * amount, MOST).astype(np.float32)
    lit = base * np.exp(-target[..., None] * BAND_DIM)

    # Mean strength a step inside the JWST edge over a step outside, against the optical's own.
    seam = None
    out_by = nd.distance_transform_edt(~sharp)
    inside = valid & (seen > 0.5) & (depth_in > step) & (depth_in < 2 * step)
    outside = valid & (seen > 0.5) & (out_by > 0) & (out_by < step)
    if inside.sum() > 500 and outside.sum() > 500:
        ratio = lambda v: float(v[inside].mean() / max(v[outside].mean(), 1e-9))
        seam = {"target": round(ratio(target), 2), "optical": round(ratio(optical), 2)}

    os.makedirs(out, exist_ok=True)
    grid_to_polar(grid, target).astype(np.float32).tofile(os.path.join(out, "target.f32"))
    grid_to_polar(grid, codes, 0).astype(np.uint8).tofile(os.path.join(out, "target_source.u8"))
    packed = np.round(255 * grid_to_polar(grid, sure)).astype(np.uint8)
    packed.tofile(os.path.join(out, "target_confidence.u8"))
    shares = {name: float((codes[valid] == code).mean()) for name, code in
              (("none", 0), ("optical", OPTICAL), ("jwstOnly", JWST), ("both", BOTH))}  # fmt: skip
    summary = {
        "id": entry["id"],
        "az": AZ,
        "rings": RINGS,
        "rMin": R_MIN,
        "rMax": 1.0,
        "radiusKpc": round(float(radius_kpc), 2),
        "quantity": "dust dimming, ln units of the mean of g and r",
        "sourceCodes": {"0": "no data", "1": "optical", "2": "JWST only", "3": "JWST and optical"},
        "scale": round(scale, 3),
        "laneThreshold": round(float(lane), 4),
        "jwstEdgeInsideOverOutside": seam,
        "laneDepth": {"photo": wanted, "smoothLight": bare, "smoothLightTimesTarget": depth(lit @ Y)},
        "sourceShares": {k: round(v, 3) for k, v in shares.items()},
    }
    with open(os.path.join(out, "target.json"), "w") as handle:
        json.dump(summary, handle, indent=1)
    print(json.dumps(summary))
    sheet(grid, os.path.join(out, f"{entry['id']}-lanes.jpg"), entry, photo, lit, target, jwst, guide)


def sheet(grid, path, entry, photo, lit, target, jwst, guide):
    """Photo, JWST, today's guide, target, lit model, photo; whole disc above, close-up below."""
    top = np.percentile((photo @ Y)[grid.radius < 0.9], 99)

    def tone(linear):
        h = linear * (1.65 / max(top, 1e-9))
        return Image.fromarray((np.clip(h * (1 + h / 16) / (1 + h), 0, 1) * 255).astype(np.uint8))

    def grey(value, gamma):
        high = max(np.percentile(value[grid.radius < 0.9], 99.3), 1e-6)
        return Image.fromarray((np.clip(value / high, 0, 1) ** gamma * 255).astype(np.uint8)).convert("RGB")

    today = Image.new("RGB", (grid.n, grid.n))
    if guide:
        with open(guide[0]) as handle:
            stored = json.load(handle)["f"]["dustGuide"]
        cells = (np.array(stored["bytes"], np.float32) / 255).reshape(
            stored["file"]["rings"], stored["file"]["az"]
        ) ** 2
        r_min = stored["file"]["rMin"]
        today = grey(polar_to_grid(grid, cells, r_min=r_min, reach=float(guide[1])), 0.6)
    model = tone(lit)
    seen = tone(photo)
    panels = [
        ("photo", seen), ("JWST column, where it exists", grey(jwst, 0.6)), ("today's preset guide", today),
        ("new target", grey(target, 0.8)), ("smooth light x new target", model), ("photo", seen),
    ]  # fmt: skip
    size = 800
    whole, close = (0.05, 0.95), ((0.5, 0.75), (0.25, 0.5))
    out = Image.new("RGB", (size * 3, size * 4))
    for i, (name, image) in enumerate(panels):
        for row, (across, down) in ((0, (whole, whole)), (2, close)):
            box = tuple(round(v * grid.n) for v in (across[0], down[0], across[1], down[1]))
            at = (i % 3 * size, (row + i // 3) * size)
            out.paste(image.crop(box).resize((size, size), Image.LANCZOS), at)
            label = f"{entry['id']}  {name}" + ("  (close-up)" if row else "")
            ImageDraw.Draw(out).text((at[0] + 8, at[1] + 8), label, fill="white")
    out.save(path, quality=90)


if __name__ == "__main__":
    args = sys.argv[1:]
    guide = None
    if "--guide" in args:
        i = args.index("--guide")
        guide, args = args[i + 1 : i + 3], args[:i]
    build(*args, guide=guide)
