#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy"]
# ///
"""
fitGalaxyArms.py: moves traced curves onto the crests of the full-extent light, extends arms while a
ridge goes on, adds the branches no curve covers, and measures width, contrast and dust lane.
Writes <work>/<id>/full/trace.json (the curator's trace) in full-extent radii.
Usage: uv run --script fitGalaxyArms.py <work> <effortRepo> <id>
"""

import json
import os
import sys

import numpy as np
from scipy import ndimage

import armFrame as frame
from armCurve import DS, node_scores, pitch_of, prominence, resample, sample_mask, smooth, solve
from armGrow import BRANCH_PROMINENCE as BRANCH_SURE, PROMINENCE, branches, clear, grow, trim
from armMeasure import centred, crest_contrast, cross_profile, dust_lanes
from armRidges import faint_level, score_volume, winding
from armStarts import start_curves

# Corridors (half width, ln units) of the two passes. Hand curves were drawn on dust lanes, well
# inside the light of a broad arm, so theirs is as wide as the tracer's.
CORRIDOR = {"hand": (0.26, 0.08), "tracer": (0.26, 0.08), "preset image trace": (0.28, 0.1)}
# The corridor of a spur: short enough for a wide one to turn it onto its neighbour.
SPUR = 0.05
# Score under which a node is unsure.
UNSURE = 0.2
# A stroke steeper than this is a bridge between arms, not an arm.
BRIDGE = np.radians(35)
# The least pitch arms are taken to have, radians: stubs at a bar end run nearly circular.
SLACK = np.radians(13)
# For an arm to go on, the light under it must stand this many sky sigmas up, and at this share of
# the faint outskirts' level.
LIT, LIT_FAINT = 6.0, 0.5
# The crest contrast a branch must show on light smoothed to an arm's width.
BRANCH_CONTRAST = 0.05


def initial_points(curve, sense):
    nodes = curve["nodes"]
    angle = np.unwrap([n["angle"] for n in nodes])
    ln = np.log(np.maximum([n["radius"] for n in nodes], 1.2 * frame.R_MIN))
    points = np.stack([angle, ln], 1)
    turned = sense * (angle[-1] - angle[0])
    # A steep stroke is no spiral to read a winding from: its radius orders it.
    if turned < 0 if abs(turned) > 2 * abs(ln[-1] - ln[0]) else ln[-1] < ln[0]:
        points = points[::-1]
    return resample(smooth(resample(points), 3))


def typical_pitch(arms):
    """The length-weighted median pitch of the galaxy's arms."""
    if not arms:
        return 0.3
    lengths = np.array([len(p) for p in arms.values()])
    order = np.argsort([pitch_of(p) for p in arms.values()])
    half = np.searchsorted(np.cumsum(lengths[order]), lengths.sum() / 2)
    return max(pitch_of(list(arms.values())[order[half]]), SLACK)


def to_curve(kind, origin, points, volume, maps, lit, traced, doubtful):
    """A fitted curve as trace JSON; nodes past `traced` were grown, `doubtful` marks them all."""
    widths, contrast, _ = cross_profile(maps["total"], points)
    score = ndimage.uniform_filter1d(node_scores(volume, points), 5)
    stands = ndimage.median_filter(prominence(maps["total"], points), 9, mode="nearest")
    lanes = dust_lanes(maps, points, widths)
    r = np.exp(points[:, 1])
    unsure = (score < UNSURE) | (stands < PROMINENCE / 2) | (sample_mask(maps["masked"], points) > 0.5)
    unsure |= (sample_mask(lit, points) < 0.5) | doubtful
    grown = np.arange(len(points)) >= traced
    faint = frame.sample(maps["total"], points[:, 0], points[:, 1]) < faint_level(maps["total"])
    # Growth into light as faint as the outskirts', or off a clear ridge, is a guess.
    unsure |= grown & (faint | ~clear(volume, maps, lit, points))
    every = 2
    nodes = []
    for i in np.unique(np.r_[np.arange(0, len(points), every), len(points) - 1]):
        node = {
            "angle": round(float(points[i, 0]), 5),
            "radius": round(float(min(r[i], 1.0)), 5),
            "width": round(float(r[i] * widths[i]), 5),
            "contrast": round(float(contrast[i]), 4),
        }
        if np.isfinite(lanes[i, 0]):
            node["laneOffset"] = round(float(lanes[i, 0]), 3)
            node["laneStrength"] = round(float(lanes[i, 1]), 3)
        if unsure[i]:
            node["unsure"] = True
        nodes.append(node)
    return {
        "kind": kind,
        "parent": None,
        "significance": round(float(np.clip(score.mean() / 0.5, 0, 1)), 3),
        "origin": origin,
        "nodes": nodes,
    }


def nearest_arm(arms, node):
    at = node["radius"] * np.array([np.cos(node["angle"]), np.sin(node["angle"])])
    gap = lambda arm: min(
        np.hypot(*(n["radius"] * np.array([np.cos(n["angle"]), np.sin(n["angle"])]) - at)) for n in arm["nodes"]
    )
    return int(np.argmin([gap(a) for a in arms])) if arms else None


def main(work, effort, galaxy):
    maps, info = frame.load_maps(work, galaxy)
    volume = score_volume(maps, info)
    starts, origin = start_curves(work, effort, galaxy)
    sense = winding(volume)
    lit = ndimage.gaussian_filter(maps["total"], 3, mode=("nearest", "wrap")) > max(LIT * info["totalNoise"], LIT_FAINT * faint_level(maps["total"]))
    lit = lit.astype(np.float32)
    lanes, spurs, arms = [], [], {}
    for i, curve in enumerate(starts):
        start = initial_points(curve, sense)
        if curve["kind"] in ("filament", "barLane"):
            lanes.append((curve["kind"], start))
            continue
        corridors = CORRIDOR[origin] if curve["kind"] == "arm" else (SPUR,)
        points = start
        for corridor in corridors:
            points = resample(smooth(solve(volume, points, corridor), 1.5))
        r = np.exp(points[:, 1])
        points = points[(r < 0.99) & (r > 1.3 * frame.R_MIN)]
        if len(points) < 4:
            continue
        if curve["kind"] == "spur":
            spurs.append(points)
            continue
        stands = float(np.median(prominence(maps["total"], points)))
        if pitch_of(points) > BRIDGE and stands < 2 * PROMINENCE:
            print(galaxy, "dropped a bridge: pitch", round(np.degrees(pitch_of(points))), "deg, prominence", round(stands, 2))
            continue
        arms[i] = centred(maps["total"], points)
    # Longest first; an arm met on the way out is either taken over or stops the growth.
    traced = {i: len(points) for i, points in arms.items()}
    typical = typical_pitch(arms)
    for i in sorted(arms, key=lambda i: -len(arms[i])):
        # A bridge's growth would steal an arm's way on.
        while i in arms and pitch_of(arms[i]) < BRIDGE:
            others = {k: v for k, v in arms.items() if k != i and pitch_of(v) < BRIDGE}
            arms[i], taken = grow(volume, arms[i], maps, others, typical, lit, sense)
            if taken is None:
                break
            traced[i] += traced[taken]
            del arms[taken]
    for i, points in arms.items():
        points = smooth(points, 2.5)
        arms[i] = trim(points, clear(volume, maps, lit, points), min(traced[i], len(points)))
    out = [to_curve("arm", "fitted", p, volume, maps, lit, traced[i], False) for i, p in arms.items()]
    width = float(np.median([n["width"] / n["radius"] for c in out for n in c["nodes"]])) if out else 0.12
    broad = ndimage.gaussian_filter(maps["total"], width / 2.355 / frame.DV, mode=("nearest", "wrap"))
    broad = np.maximum(broad, 3 * info["totalNoise"])
    for points in branches(volume, maps, arms, typical, lit, sense):
        if crest_contrast(broad, points, width).mean() < BRANCH_CONTRAST:
            continue
        weak = np.median(prominence(maps["total"], points)) < 2 * BRANCH_SURE or len(points) * DS < 1.4
        out.append(to_curve("arm", "branch", centred(maps["total"], points), volume, maps, lit, len(points), weak))
    out.sort(key=lambda c: -len(c["nodes"]))
    out += [to_curve("spur", "fitted", p, volume, maps, lit, len(p), False) for p in spurs]
    out += [to_curve(kind, "hand", p, volume, maps, lit, len(p), False) for kind, p in lanes]
    main_arms = [c for c in out if c["kind"] == "arm"]
    for curve in out:
        if curve["kind"] == "spur":
            curve["parent"] = nearest_arm(main_arms, curve["nodes"][0])
    bar = info["bar"] and {"x": 0, "y": 0, "a": info["bar"]["length"], "b": info["bar"]["length"] * 0.25, "angle": info["bar"]["angle"]}
    trace = {"tracer": "arm-fit-2", "startedFrom": origin, "curves": out, **({"bar": bar} if bar else {})}
    with open(os.path.join(work, galaxy, "full", "trace.json"), "w") as handle:
        json.dump(trace, handle)
    print(galaxy, "from", origin, "arms", len(main_arms), "of which branches", sum(c["origin"] == "branch" for c in out), "spurs", len(spurs))


if __name__ == "__main__":
    main(*sys.argv[1:4])
