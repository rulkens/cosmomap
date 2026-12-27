#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
youngArmOffsets.py: where young light stands across each traced arm, against its dust lane.
Profiles run along the arm's normal, positive away from the galaxy's centre (the convex side).
Usage: youngArmOffsets.py <seed.json> <rawDir> <structuresDir> <youngDir> <id>…
"""

import json
import os
import sys

import numpy as np
from scipy import ndimage

from extractGalaxyYoung import disc_axes, polar_at

# Profile reach, its step, arm sample spacing and the common blur, pc.
REACH_PC, STEP_PC, SPACING_PC, BLUR_PC = 800.0, 20.0, 150.0, 100.0
# Samples of one bootstrap block: about a kpc of arm, the scale neighbours stop being independent.
BLOCK = 7
# Arms are not read inside this radius, where bars and nuclei are.
INNER = 0.15


def arm_points(arm, disc_pc):
    """Points and outward normals every SPACING_PC along one traced arm."""
    angle = np.unwrap([n["angle"] for n in arm["nodes"]])
    radius = np.array([n["radius"] for n in arm["nodes"]])
    t = np.linspace(0, len(angle) - 1, 50 * len(angle))
    a, r = (np.interp(t, np.arange(len(angle)), v) for v in (angle, radius))
    xy = np.stack([r * np.cos(a), r * np.sin(a)], 1)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(xy, axis=0), axis=1))]) * disc_pc
    at = np.arange(0, length[-1], SPACING_PC)
    points = np.stack([np.interp(at, length, xy[:, i]) for i in (0, 1)], 1)
    tangent = np.gradient(points, axis=0) if len(points) > 1 else np.zeros_like(points)
    normal = np.stack([-tangent[:, 1], tangent[:, 0]], 1)
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-12)
    normal *= np.where((normal * points).sum(1) < 0, -1, 1)[:, None]
    keep = np.hypot(*points.T) > INNER
    return points[keep], normal[keep]


def peak_of(offsets, profile):
    """The profile's highest point, refined by a parabola."""
    k = int(np.clip(profile.argmax(), 1, len(profile) - 2))
    a, b, c = profile[k - 1 : k + 2]
    return float(offsets[k] + STEP_PC * 0.5 * (a - c) / (a - 2 * b + c - 1e-12))


def main(seed_path, raw_dir, structures, young_dir, galaxy):
    derived = os.path.join(young_dir, galaxy, "derived")
    with open(os.path.join(derived, "young.json")) as handle:
        meta = json.load(handle)
    with open(os.path.join(structures, f"dust-{galaxy}.json")) as handle:
        arms = [a for a in json.load(handle)["arms"] if a["kind"] == "arm"]
    side, disc_pc = meta["side"], meta["discRadiusPc"]
    young = np.fromfile(os.path.join(derived, "young.f32"), np.float32).reshape(side, side, 2)
    x, y = disc_axes(side)
    raw = os.path.join(raw_dir, galaxy, "derived")
    column = polar_at(raw, "column.f32", x, y).astype(np.float32)
    covered = polar_at(raw, "coverage.u8", x, y) > 0.99
    sigma = BLUR_PC / (2 * disc_pc / side)
    maps = {"dust": column, "blue": young[..., 0], "halpha": young[..., 1]}
    maps = {k: ndimage.gaussian_filter(v, sigma) for k, v in maps.items()}
    # Young light outside its source's footprint is exactly zero over wide areas.
    covered &= ndimage.uniform_filter((young[..., 0] > 0).astype(np.float32), int(8 * sigma)) > 0.05

    offsets = np.arange(-REACH_PC, REACH_PC + STEP_PC, STEP_PC)
    blocks = []
    for arm in arms:
        points, normals = arm_points(arm, disc_pc)
        across = points[:, None, :] + normals[:, None, :] * offsets[None, :, None] / disc_pc
        at = np.array([(across[..., 1] + 1) / 2 * side - 0.5, (across[..., 0] + 1) / 2 * side - 0.5])
        seen = ndimage.map_coordinates(covered.astype(np.float32), at, order=0).min(1) > 0.5
        profiles = {k: ndimage.map_coordinates(v, at, order=1)[seen] for k, v in maps.items()}
        for start in range(0, int(seen.sum()), BLOCK):
            blocks.append({k: (v[start : start + BLOCK].sum(0), len(v[start : start + BLOCK]))
                           for k, v in profiles.items()})

    def peaks(pick):
        mean = {k: sum(blocks[i][k][0] for i in pick) / sum(blocks[i][k][1] for i in pick) for k in maps}
        return mean, {k: peak_of(offsets, v) for k, v in mean.items()}

    mean, at_peak = peaks(range(len(blocks)))
    random = np.random.default_rng(1)
    draws = [peaks(random.integers(0, len(blocks), len(blocks)))[1] for _ in range(400)]
    out = {"samples": sum(b["dust"][1] for b in blocks)}
    for k in maps:
        out[k + "PeakPc"] = round(at_peak[k])
        out[k + "Contrast"] = round(float(mean[k].max() / max(mean[k].min(), 1e-12)), 2)
    for k in ("blue", "halpha"):
        shift = np.array([d[k] - d["dust"] for d in draws])
        out[k + "MinusDustPc"] = [round(at_peak[k] - at_peak["dust"]),
                                  *(round(float(v)) for v in np.percentile(shift, [16, 84]))]
    print(galaxy, json.dumps(out))
    np.savez(os.path.join(derived, "youngArmProfiles.npz"), offsets=offsets, **mean)


if __name__ == "__main__":
    for name in sys.argv[5:]:
        main(*sys.argv[1:5], name)
