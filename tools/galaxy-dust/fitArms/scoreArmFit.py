#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy"]
# ///
"""
scoreArmFit.py: curves against the light smoothed to about an arm width. `contrast` is the light
across the curve: crest over the mean of both sides, one arm width away, averaged along each arm;
`covered`/`noRidge` compare with azimuthal maxima of the same light. `chance` is the same curves
turned about the centre. Prints and writes <work>/<id>/metrics.json.
Usage: uv run --script scoreArmFit.py <work> <effortRepo> <id>
"""

import json
import os
import sys

import numpy as np
from scipy import ndimage, signal
from scipy.spatial import cKDTree

import armFrame as frame
from armMeasure import crest_contrast
from armStarts import start_curves

# Radii scored, peak prominence (ln light) of a ridge and a strong one, and the rings a strong
# ridge must be followed over.
RADII, PROMINENCE, STRONG, CHAIN = (0.1, 0.95), 0.03, 0.08, 14
TURNS = np.radians((40, 80, 130, 170, 230, 280, 320))


def ridge_points(light, floor):
    """(angle, ln r) of azimuthal maxima, and of those on a long, strong chain."""
    light = np.log(np.maximum(light, floor))
    every, strong, chains = [], [], []
    for ring, r in enumerate(frame.ring_radius()):
        if not RADII[0] < r < RADII[1]:
            continue
        peaks, found = signal.find_peaks(np.tile(light[ring], 3), prominence=PROMINENCE, wlen=frame.NA // 2)
        inside = (peaks >= frame.NA) & (peaks < 2 * frame.NA)
        for peak, prominence in zip(peaks[inside] - frame.NA, found["prominences"][inside]):
            point = ((peak + 0.5) * frame.DU, np.log(r))
            every.append(point)
            if prominence < STRONG:
                continue
            near = [c for c in chains if 0 < ring - c["ring"] <= 3 and abs((peak - c["peak"] + 256) % 512 - 256) <= 6]
            chain = min(near, key=lambda c: ring - c["ring"], default=None)
            if chain is None:
                chain = {"first": ring, "points": []}
                chains.append(chain)
            chain.update(ring=ring, peak=peak)
            chain["points"].append(point)
    for chain in chains:
        if chain["ring"] - chain["first"] >= CHAIN:
            strong += chain["points"]
    return np.array(every), np.array(strong)


def samples(curve, turn=0.0):
    """One curve as dense (angle, ln r) points inside the scored radii, evenly spaced."""
    nodes = curve["nodes"]
    angle = np.unwrap([n["angle"] for n in nodes])
    ln = np.log(np.maximum([n["radius"] for n in nodes], frame.R_MIN))
    along = np.r_[0, np.cumsum(np.hypot(np.diff(angle), np.diff(ln)))]
    at = np.arange(0, along[-1], 0.03)
    points = np.stack([np.interp(at, along, angle) + turn, np.interp(at, along, ln)], 1)
    r = np.exp(points[:, 1])
    return points[(r > RADII[0]) & (r < RADII[1])]


def tree(points):
    """Nearest-point search that wraps in angle."""
    points = np.column_stack([np.mod(points[:, 0], 2 * np.pi), points[:, 1]])
    return cKDTree(np.concatenate([points + [shift, 0] for shift in (-2 * np.pi, 0, 2 * np.pi)]))


def measure(curves, light, every, strong, width):
    ridges = tree(every)
    runs = []
    for turn in (0.0, *TURNS):
        sampled = [samples(c, turn) for c in curves]
        sampled = [p for p in sampled if len(p) > 8]
        if not sampled:
            return None
        points = np.concatenate(sampled)
        per_arm = [float(crest_contrast(light, p, width).mean()) for p in sampled]
        contrast = np.concatenate([crest_contrast(light, p, width) for p in sampled])
        distance = ridges.query(np.column_stack([np.mod(points[:, 0], 2 * np.pi), points[:, 1]]))[0]
        covered = tree(points).query(strong)[0] < 0.5 * width if len(strong) else np.zeros(1)
        runs.append((contrast.mean(), (contrast > 0.05).mean(), np.median(distance) / width, covered.mean(), (distance > 0.5 * width).mean(), per_arm, len(points)))
    keys = ("contrast", "shareOverRidge", "medianWidths", "strongCovered", "noRidge")
    out = {k: round(float(runs[0][i]), 3) for i, k in enumerate(keys)}
    out["chance"] = {k: round(float(np.mean([run[i] for run in runs[1:]])), 3) for i, k in enumerate(keys)}
    out["length"] = round(runs[0][6] * 0.03, 1)
    out["perArm"] = [round(v, 3) for v in runs[0][5]]
    return out


def lane_summary(curves):
    nodes = [n for c in curves if c["kind"] == "arm" for n in c["nodes"]]
    offsets = [n["laneOffset"] for n in nodes if "laneOffset" in n]
    if not offsets:
        return None
    return {
        "measuredShare": round(len(offsets) / len(nodes), 2),
        "medianOffsetWidths": round(float(np.median(offsets)), 2),
        "quartiles": [round(float(np.percentile(offsets, q)), 2) for q in (25, 75)],
        "insideShare": round(float(np.mean(np.array(offsets) < 0)), 2),
    }


def main(work, effort, galaxy):
    maps, info = frame.load_maps(work, galaxy)
    with open(os.path.join(work, galaxy, "full", "trace.json")) as handle:
        curves = json.load(handle)["curves"]
    fitted = [c for c in curves if c["kind"] == "arm"]
    starts, origin = start_curves(work, effort, galaxy)
    starts = [c for c in starts if c["kind"] == "arm"]
    width = float(np.median([n["width"] / n["radius"] for c in fitted for n in c["nodes"]]))
    light = ndimage.gaussian_filter(maps["total"], width / 2.355 / frame.DV, mode=("nearest", "wrap"))
    # Sky-subtracted light goes negative: floored, or a ratio against it means nothing.
    light = np.maximum(light, 3 * info["totalNoise"])
    every, strong = ridge_points(light, 3 * info["totalNoise"])
    result = {
        "galaxy": galaxy,
        "from": origin,
        "widthLn": round(width, 3),
        "start": measure(starts, light, every, strong, width),
        "fit": measure(fitted, light, every, strong, width),
        "lane": lane_summary(curves),
        "unsureShare": round(float(np.mean([bool(n.get("unsure")) for c in fitted for n in c["nodes"]])), 2),
    }
    with open(os.path.join(work, galaxy, "metrics.json"), "w") as handle:
        json.dump(result, handle, indent=1)
    s, f = result["start"], result["fit"]
    print(galaxy, " ".join(f"{k} {s[k]}->{f[k]} [{f['chance'][k]}]" for k in ("contrast", "shareOverRidge", "medianWidths", "strongCovered", "noRidge")), "lane", result["lane"], "perArm", f["perArm"])


if __name__ == "__main__":
    main(*sys.argv[1:4])
