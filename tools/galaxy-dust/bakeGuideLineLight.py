#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy"]
# ///
"""
bakeGuideLineLight.py: a galaxy's measured H-alpha, from the maps of extractGalaxyHii.py, on the
grid of its light guide, as `<id>/measured/lineLight.json`. Past the narrow-band footprint it is
predicted from young light and dust.
Usage: uv run --script tools/galaxy-dust/bakeGuideLineLight.py <id>/derived
(after extractGalaxyLight.py and writeGalaxyDustGuide.ts)
"""

import base64
import json
import os
import sys

import numpy as np

# Regions listed one by one; `lineLight.constants.ts` draws as many.
REGIONS = 150
# Samples a side of a guide cell.
SUB = 4
LSUN = 3.828e33
# The line light's share of the galaxy, and the young share that earns all of it: lineLight.constants.ts.
LINE_SHARE, FULL_LINE_YOUNG_SHARE = 0.015, 0.05
# Line light per cell without a map: young^a * column^b, as lineLight.constants.ts.
POWERS = (0.69, 0.29)


def cell_points(guide):
    """Sub-sample points of every cell (x, z in guide radii) and the area each stands for."""
    az, rings = guide["az"], guide["rings"]
    offset = (np.arange(SUB) + 0.5) / SUB
    if guide.get("grid") == "square":
        x = (np.arange(az)[:, None] + offset).ravel() / az * 2 - 1
        z = (np.arange(rings)[:, None] + offset).ravel() / rings * 2 - 1
        x, z = np.meshgrid(x, z)
        area = np.full(x.shape, 4 / (az * rings) / SUB**2)
    else:
        r_min = guide["rMin"]
        radius = r_min ** (1 - (np.arange(rings)[:, None] + offset).ravel() / rings)
        angle = (np.arange(az)[:, None] + offset).ravel() / az * 2 * np.pi
        x, z = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
        step = -np.log(r_min) / rings / SUB
        area = np.broadcast_to(radius[:, None] ** 2 * step * 2 * np.pi / (az * SUB), x.shape)
    return x, z, area


def dust_column(dust, x, z):
    grid = dust["file"]
    column = grid["max"] * (np.array(dust["bytes"]).reshape(grid["rings"], grid["az"]) / 255) ** 2
    radius = np.maximum(np.hypot(x, z), 1e-9)
    ring = np.log(radius / grid["rMin"]) / np.log(grid["rMax"] / grid["rMin"]) * grid["rings"]
    turn = np.mod(np.arctan2(z, x), 2 * np.pi) / (2 * np.pi) * grid["az"]
    at = column[np.clip(ring.astype(int), 0, grid["rings"] - 1), turn.astype(int) % grid["az"]]
    return np.where(ring < grid["rings"], at, 0)


def bake(guide, dust, kpc, derived):
    """(the measurements, report) on the light guide's grid."""
    with open(os.path.join(derived, "hii.json")) as handle:
        catalogue = json.load(handle)
    with open(os.path.join(derived, "halpha.json")) as handle:
        grid = json.load(handle)
    shape = (grid["rings"], grid["az"])
    halpha = np.fromfile(os.path.join(derived, "halpha.f32"), np.float32).reshape(shape)
    covered = np.fromfile(os.path.join(derived, "halpha.coverage.u8"), np.uint8).reshape(shape) > 0
    # Guide radii per radius of the measured maps.
    scale = grid["discRadiusPc"] / (kpc * 1000) if kpc else 1.0
    radius_pc = grid["discRadiusPc"] / scale

    x, z, area = cell_points(guide)
    mx, mz = x / scale, z / scale
    radius = np.maximum(np.hypot(mx, mz), 1e-9)
    ring = np.floor((1 - np.log(radius) / np.log(grid["rMin"])) * shape[0]).astype(int)
    turn = (np.mod(np.arctan2(mz, mx), 2 * np.pi) / (2 * np.pi) * shape[1]).astype(int) % shape[1]
    # The centre inside the first ring takes that ring.
    nearest = np.clip(ring, 0, shape[0] - 1), turn
    seen = covered[nearest] & (ring < shape[0])
    measured = np.where(seen, np.maximum(np.nan_to_num(halpha[nearest]), 0), 0)

    listed = sorted(catalogue["regions"], key=lambda r: -r[2])[:REGIONS]
    listed_light = np.zeros_like(measured)
    for px, pz, _, size, *_ in listed:
        # A listed region's own light leaves the map: it is drawn on its own.
        near = np.hypot(mx - px, mz - pz) * grid["discRadiusPc"] < size
        listed_light = np.where(near, measured, listed_light)
    rest = measured - listed_light

    size = guide["rings"], guide["az"]
    per_cell = lambda a: a.reshape(size[0], SUB, size[1], SUB).sum((1, 3))
    cell_area = per_cell(area)
    seen_area = per_cell(area * seen)
    share_seen = seen_area / cell_area
    cells = per_cell(area * rest) / np.maximum(seen_area, 1e-12)
    young = guide["youngMax"] * (np.array(guide["young"]).reshape(size) / 255) ** 2
    column = per_cell(area * dust_column(dust, x, z)) / cell_area
    predicted = young ** POWERS[0] * column ** POWERS[1]
    full = share_seen > 0.9
    match = (cells * cell_area)[full].sum() / max((predicted * cell_area)[full].sum(), 1e-12)
    cells = share_seen * cells + (1 - share_seen) * match * predicted

    pc2 = radius_pc**2
    regions_light = sum(10 ** r[2] for r in listed)
    total = (cells * cell_area).sum() * pc2 * LSUN + regions_light
    top = float(np.percentile(cells, 99.9))
    ha = np.round(255 * np.sqrt(np.clip(cells / top, 0, 1))).astype(np.uint8).ravel()
    hii = [
        {"x": round(px * scale, 4), "z": round(pz * scale, 4), "share": float(f"{10 ** log_l / total:.3g}"), "radiusPc": round(size_pc)}
        for px, pz, log_l, size_pc, *_ in listed
        if np.hypot(px, pz) * scale < 1
    ]
    # Registration check: measured cells against the guide's own young light, and turned.
    pick = full & (young > 0)
    def match_with(other):
        return float(np.corrcoef(np.sqrt(cells[pick]), np.sqrt(other[pick]))[0, 1])
    report = {
        "scale": round(scale, 3),
        "covered": round(float((share_seen * cell_area).sum() / cell_area.sum()), 2),
        "listedShare": round(regions_light / total, 2),
        "youngR": round(match_with(young), 2),
        "youngRTurned": round(match_with(np.roll(young, size[1] // 4, 1)), 2),
    }
    area_of = lambda a: float((a * cell_area).sum())
    old = guide["oldMax"] * (np.array(guide["old"]).reshape(size) / 255) ** 2
    young_share = area_of(young) / max(area_of(old) + area_of(young), 1e-12)
    line = LINE_SHARE * min(1, young_share / FULL_LINE_YOUNG_SHARE)
    source = {"kind": "measured", "from": f'{catalogue["credit"]}, {catalogue["licence"]}'}
    out = {
        "maps.lineLight": {
            "value": {
                "grid": {"kind": "polar", "columns": size[1], "rings": size[0], "rMin": guide["rMin"]},
                "bytes": base64.b64encode(ha.tobytes()).decode(),
            },
            "source": source,
        },
        "maps.regions": {"value": hii, "source": source},
        "disc.lineShare": {"value": line / (1 - line), "source": source},
    }
    return out, report


def main(derived):
    with open(os.path.join(derived, "light.json")) as handle:
        guide = json.load(handle)
    with open(os.path.join(derived, "guide.json")) as handle:
        file = json.load(handle)
    dust = {"file": file, "bytes": np.fromfile(os.path.join(derived, "guide.u8"), np.uint8)}
    measured = os.path.join(os.path.dirname(os.path.normpath(derived)), "measured")
    extent = os.path.join(measured, "extent.json")
    kpc = None
    if os.path.exists(extent):
        with open(extent) as handle:
            kpc = json.load(handle)["radiusKpc"]["value"]
    out, report = bake(guide, dust, kpc, derived)
    os.makedirs(measured, exist_ok=True)
    with open(os.path.join(measured, "lineLight.json"), "w") as handle:
        json.dump(out, handle)
    print(derived, report)


if __name__ == "__main__":
    main(sys.argv[1])
