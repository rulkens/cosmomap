#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
placeGalaxyYoung.py: one galaxy's measured blue young light, placed in its document's full-disc
frame and map encoding. The light map of photoLight.json stays the total; HST places the blue light
where it saw, that file's own maps where it did not. H-alpha is written only for a galaxy with no
lineLight.json beside it (a catalogue's stands), its compact peaks listed as HII regions.
Usage: placeGalaxyYoung.py <youngSeed.json> <fullSeed.json> <youngDir> <photoLight.json>
       <starsTsv> <id> [--columns 768]   (writes <youngDir>/<id>/measured/youngLight.json)
"""

import argparse
import json
import os

import numpy as np
from scipy import ndimage

import extractGalaxyDust as dust
import galaxyMap

R_MIN = 0.02
# The hand-over at the edge of the Hubble frame, and the scale above which the total's own young
# light sets the level, pc.
EDGE_PC, LEVEL_PC = 600.0, 400.0
# The most of a place's light the blue young stars may be.
YOUNG_MOST = 0.8
# Gaia stars brighter than this leave a halo wider than their mask.
HALO_G = 16.5
# A map's brightest cells are clipped here before the square-root byte coding, or one knot takes
# the whole range.
CLIP = 99.97
# A place's HST light is scaled up at most this much over the galaxy's mean factor.
GAIN_MOST = 3.0
# HST's empty patches in the faintest BLIND_BELOW percent of the total's young light are filled
# from the total, handed over within NEAR_PC.
NEAR_PC, BLIND_BELOW = 150.0, 60
# HII regions listed from an H-alpha image (`lineLight.constants.ts` draws as many): compact light
# over an opening this wide in pc, this many noise units high, clear of an active nucleus.
REGIONS, HII_WINDOW_PC, HII_SNR, HII_EDGE, NUCLEUS_PC = 150, 250.0, 5.0, 0.2, 300.0


def cells(columns, over=3):
    """Full-disc points of a log-polar grid of columns x columns/2 cells, `over` a side per cell."""
    rings = columns // 2
    r = R_MIN ** (1 - (np.arange(rings * over) + 0.5) / (rings * over))
    t = (np.arange(columns * over) + 0.5) * 2 * np.pi / (columns * over)
    return np.outer(r, np.cos(t)), np.outer(r, np.sin(t))


def mean_of(values, over=3):
    rows, cols = values.shape
    return values.reshape(rows // over, over, cols // over, over).mean((1, 3))


def polar_read(values, x, y):
    """A log-polar map at full-disc points."""
    rings, columns = values.shape
    ring = (1 - np.log(np.maximum(np.hypot(x, y), R_MIN)) / np.log(R_MIN)) * rings - 0.5
    turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * columns - 0.5
    return ndimage.map_coordinates(values, [np.clip(ring, 0, rings - 1), turn], order=1, mode="grid-wrap")


def decode(record):
    grid = record["grid"]
    values = (galaxyMap.codes(record) / 255) ** 2
    values = values.reshape(grid["rings"], grid["columns"])
    return values / area_mean(values)


def encode(values, fine=False):
    """`fine` for starlight (galaxyMap.light_codes)."""
    top = float(np.percentile(values[values > 0], CLIP)) if (values > 0).any() else 1.0
    unit = np.clip(values / top, 0, 1)
    coded = galaxyMap.light_codes(unit) if fine else np.round(255 * np.sqrt(unit))
    grid = {"kind": "polar", "columns": values.shape[1], "rings": values.shape[0], "rMin": R_MIN}
    return galaxyMap.stored(coded, grid)


def area_mean(values):
    area = R_MIN ** (-2 * np.arange(values.shape[0]) / values.shape[0])
    return float((values * area[:, None]).sum() / (area.sum() * values.shape[1]))


def compact_peaks(image, cell_pc):
    """Compact light of a square face-on image over its neighbourhood: at most REGIONS regions
    (row, column, flux, radius in pc), the highest peaks first, and their light as an image."""
    window = int(round(HII_WINDOW_PC / cell_pc)) | 1
    ground = ndimage.uniform_filter(ndimage.grey_opening(image, size=window), window)
    over = np.maximum(image - ground, 0)
    soft = ndimage.gaussian_filter(over, 1.5)
    noise = np.median(np.abs(image - ndimage.gaussian_filter(image, 1.5))[image > 0]) * 1.4826
    rows, cols = np.nonzero((soft == ndimage.maximum_filter(soft, 5)) & (soft > HII_SNR * noise))
    centre = image.shape[0] / 2
    clear = np.hypot(rows - centre, cols - centre) * cell_pc > NUCLEUS_PC
    rows, cols = rows[clear], cols[clear]
    spots, taken, found = np.zeros_like(image), np.zeros(image.shape, bool), []
    for i in np.argsort(-soft[rows, cols]):
        r, c = rows[i], cols[i]
        if taken[r, c]:
            continue
        top, left = max(r - window // 2, 0), max(c - window // 2, 0)
        at = np.s_[top : r + window // 2 + 1, left : c + window // 2 + 1]
        # A nebula, wings and all, as a catalogue's mask takes it: down to this share of its peak.
        labels, _ = ndimage.label(soft[at] > HII_EDGE * soft[r, c])
        whole = (labels == labels[r - top, c - left]) & ~taken[at]
        spots[at] = np.where(whole, over[at], spots[at])
        taken[at] |= whole
        found.append((r, c, float(over[at][whole].sum()), float(np.sqrt(whole.sum() / np.pi) * cell_pc)))
        if len(found) == REGIONS:
            break
    return found, spots


def main():
    parser = argparse.ArgumentParser()
    for name in ("seed", "full", "young", "light", "stars", "id"):
        parser.add_argument(name)
    parser.add_argument("--columns", type=int, default=768)
    args = parser.parse_args()
    with open(args.seed) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == args.id)
    with open(args.full) as handle:
        full = json.load(handle)[0]
    with open(args.light) as handle:
        light = {key: record["value"] for key, record in json.load(handle).items()}
    derived = os.path.join(args.young, args.id, "derived")
    with open(os.path.join(derived, "young.json")) as handle:
        meta = json.load(handle)
    side, disc_pc = meta["side"], meta["discRadiusPc"]
    young = np.fromfile(os.path.join(derived, "young.f32"), np.float32).reshape(side, side, 2)
    frame = np.fromfile(os.path.join(derived, "youngFrame.u8"), np.uint8).reshape(384, 384) > 127

    share = light["disc.youngShare"]
    young_total = decode(light["maps.young"]) * share
    total = young_total + decode(light["maps.old"]) * (1 - share)

    # The hand-over weight, on the young grid: 0 outside the frame, 1 from EDGE_PC inside it.
    # Holes (cut stars, chip gaps) are no edge of the frame.
    at = (np.arange(384) + 0.5) * 2 / 384 - 1
    u, v = np.meshgrid(at, at)
    inside = ndimage.binary_fill_holes(ndimage.binary_closing(frame, iterations=4)) & (np.hypot(u, v) < 0.98)
    weight = np.clip(ndimage.distance_transform_edt(inside) * (2 * disc_pc / 384) / EDGE_PC, 0, 1).astype(np.float32)

    def from_young(values, x, y):
        """A square young-grid map at full-disc points."""
        u, v = dust.sky_to_disc(entry, *dust.disc_to_sky(full, x, y))
        n = values.shape[0]
        return ndimage.map_coordinates(values, [(v + 1) * n / 2 - 0.5, (u + 1) * n / 2 - 0.5], order=1)

    # Level: at LEVEL_PC and above, the total's young light; below it, what HST saw.
    fx, fy = dust.sky_to_disc(full, *dust.disc_to_sky(entry, u, v))
    sigma = LEVEL_PC / (2 * disc_pc / 384)
    blur = lambda a: ndimage.gaussian_filter(a.astype(np.float32), sigma)

    def matched(channel, ground):
        """The factor on HST's light, and the total's own young light where HST has next to none."""
        low = young[..., channel].reshape(384, 5, 384, 5).mean((1, 3))
        level = polar_read(ground, fx, fy)
        gain = blur(level * weight) / np.maximum(blur(low * weight), 1e-6 * float(np.percentile(low, 99)))
        gain = np.minimum(gain, GAIN_MOST * (level * weight).sum() / max((low * weight).sum(), 1e-30))
        # Broad patches of exact zero where the total is faint are HST running out, not dark sky.
        # The hand-over is finished before their edge, so no contour is drawn round them.
        blind = ndimage.binary_opening((low == 0) & (level < np.percentile(level[inside], BLIND_BELOW)), iterations=2)
        reach = NEAR_PC / (2 * disc_pc / 384)
        wide = ndimage.binary_dilation(blind, iterations=int(round(2 * reach)))
        lost = ndimage.gaussian_filter(wide.astype(np.float32), reach)
        return gain * (1 - lost), lost * level

    x, y = cells(args.columns)
    w = mean_of(from_young(weight, x, y))
    out, fills = {}, {}
    channels = [("young", 0, young_total)]
    if not os.path.exists(os.path.join(os.path.dirname(args.light), "lineLight.json")):
        # With no catalogue, the line light outside the frame follows the young light.
        channels.append(("lineLight", 1, young_total / area_mean(young_total)))
    for key, channel, ground in channels:
        gain, short = matched(channel, ground)
        seen = mean_of(from_young(young[..., channel], x, y) * from_young(gain, x, y) + from_young(short, x, y))
        fills[key] = mean_of(polar_read(ground, x, y))
        out[key] = fills[key] + w * (seen - fills[key])
        if key == "lineLight":
            listed, spots = compact_peaks(young[..., channel], 2 * disc_pc / side)
            rest = from_young(young[..., channel] - spots, x, y) * from_young(gain, x, y)
            fills["diffuse"] = fills[key]
            out["diffuse"] = fills[key] + w * (mean_of(rest + from_young(short, x, y)) - fills[key])
            # A region's light in the placed map is its own times the factor at its place.
            factor_at = gain * weight

    # Bright foreground stars: there the smooth maps stand in, as outside the frame.
    halos = 0
    cx, cy = mean_of(x), mean_of(y)
    for ra, dec, gmag in dust.real_stars(args.stars):
        u, v = dust.sky_to_disc(full, ra, dec)
        if gmag > HALO_G or np.hypot(u, v) < 0.05 or np.hypot(u, v) > 1:
            continue
        reach = min(2.4 * 10 ** ((19 - gmag) / 7), 40.0) / (full["discRadiusPx"] * full["pixelScaleArcsec"])
        away = np.hypot(cx - u, (cy - v) * np.cos(dust.map_inclination(full)))
        lost = np.clip(2 - away / reach, 0, 1)
        if not lost.any():
            continue
        halos += 1
        for key, values in out.items():
            values += lost * (fills[key] - values)

    # The total bounds the blue light, at the total's own cells.
    factor = args.columns // total.shape[1]
    coarse = lambda a: a.reshape(total.shape[0], factor, total.shape[1], factor).mean((1, 3))
    fine = lambda a: ndimage.zoom(a, factor, order=1, mode="nearest", grid_mode=True)
    limit = np.minimum(1, YOUNG_MOST * total / np.maximum(coarse(out["young"]), 1e-9))
    blue = out["young"] * fine(ndimage.minimum_filter(limit, 3))
    remaining = total - coarse(blue)
    new_share = area_mean(blue) / area_mean(total)

    source = {"kind": "measured", "from": "HST B and I, placed by placeGalaxyYoung.py"}
    records = {
        "maps.young": (encode(blue, True), source),
        "maps.old": (encode(np.repeat(np.repeat(remaining, factor, 0), factor, 1), True), source),
        "disc.youngShare": (new_share, source),
    }
    if "lineLight" in out:
        lines = {"kind": "measured", "from": meta["halphaSource"] + "; young light outside its frame"}
        # What the regions took is their share of all the line light, which stays as it was.
        taken = 1 - area_mean(np.maximum(out["diffuse"], 0)) / area_mean(np.maximum(out["lineLight"], 0))
        placed = [flux * factor_at[r * 384 // side, c * 384 // side] for r, c, flux, _ in listed]
        regions = []
        for (r, c, _, radius_pc), light_here in zip(listed, placed):
            u, v = ((np.array([c, r]) + 0.5) * 2 / side - 1).tolist()
            px, pz = dust.sky_to_disc(full, *dust.disc_to_sky(entry, u, v))
            if light_here > 0 and np.hypot(px, pz) < 1:
                share_here = float(f"{taken * light_here / sum(placed):.3g}")
                regions.append({"x": round(float(px), 4), "z": round(float(pz), 4), "share": share_here, "radiusPc": round(radius_pc)})
        records["maps.lineLight"] = (encode(np.maximum(out["diffuse"], 0)), lines)
        records["maps.regions"] = (regions, lines)
    folder = os.path.join(args.young, args.id, "measured")
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, "youngLight.json"), "w") as handle:
        json.dump({key: {"value": value, "source": s} for key, (value, s) in records.items()}, handle)

    summed = remaining + coarse(blue)
    print(args.id, json.dumps({
        "youngShare": [round(share, 3), round(new_share, 3)],
        "discInFrame": round(area_mean(w), 3),
        "sumOverTotal": round(area_mean(summed) / area_mean(total), 4),
        "negative": int((remaining < 0).sum()),
        "cappedLight": round(1 - area_mean(blue) / area_mean(out["young"]), 3),
        "halos": halos,
    }))


if __name__ == "__main__":
    main()
