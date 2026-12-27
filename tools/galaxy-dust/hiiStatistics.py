#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
hiiStatistics.py: what an invented HII population is drawn from, measured on the galaxies that
extractGalaxyHii.py wrote: luminosity function, size-luminosity relation, count per star-formation
rate, diffuse share, and distance downstream of the traced dust arm.
Usage: uv run --script tools/galaxy-dust/hiiStatistics.py <seed.json> <outDir> <structuresDir>
"""

import json
import os
import sys

import numpy as np

import extractGalaxyDust as dust

# Below this the MUSE nebula list thins out at the farthest galaxies, erg/s.
COMPLETE_LOG_L = 37.5
# Murphy+2011, Kroupa IMF: Msun/yr per erg/s of attenuation-corrected H-alpha.
SFR_PER_LHA = 5.37e-42


def arm_offsets(curves, x, z, disc_pc):
    """Signed distance of each point from its nearest dust arm, + on the side rotation carries to."""
    arms = [c["nodes"] for c in curves if c["kind"] == "arm"]
    ridges = []
    for nodes in arms:
        angle = np.unwrap([n["angle"] for n in nodes])
        radius = np.array([n["radius"] for n in nodes])
        t = np.linspace(0, 1, 400)
        s = np.linspace(0, 1, len(nodes))
        ridges.append((np.interp(t, s, angle), np.interp(t, s, radius)))
    if not ridges:
        return np.array([])
    # Trailing arms: going outward runs against the rotation.
    sense = -np.sign(sum(a[-1] - a[0] for a, _ in ridges))
    best = np.full(len(x), np.inf)
    signed = np.full(len(x), np.nan)
    for angle, radius in ridges:
        px, pz = radius * np.cos(angle), radius * np.sin(angle)
        distance = np.hypot(x[:, None] - px, z[:, None] - pz)
        near = distance.argmin(1)
        d = distance[np.arange(len(x)), near]
        turn = np.angle(np.exp(1j * (np.arctan2(z, x) - angle[near])))
        # A point past the end of a ridge has no side of it.
        take = (d < best) & (near > 0) & (near < len(angle) - 1)
        best[take] = d[take]
        signed[take] = (d * np.sign(turn) * sense)[take]
    return signed[best < 0.1] * disc_pc


def main(seed_path, out_dir, structures):
    with open(seed_path) as handle:
        seed = {e["id"]: e for e in json.load(handle)}
    luminosities, sizes, size_l, offsets = [], [], [], []
    print("galaxy    regions  slope  N>37.5/SFR  SFR    DIG   arm offset pc (median, share downstream)")
    for galaxy, entry in seed.items():
        derived = os.path.join(out_dir, galaxy, "derived")
        path = os.path.join(derived, "hii.json")
        if entry.get("heldOut") or not os.path.exists(path):
            continue
        with open(path) as handle:
            data = json.load(handle)
        rows = np.array(data["regions"], float)
        x, z, log_l, size = rows[:, 0], rows[:, 1], rows[:, 2], rows[:, 3]
        bright = log_l[log_l > COMPLETE_LOG_L]
        # Maximum-likelihood slope of dN/dL ~ L^-a above the completeness limit.
        slope = 1 + len(bright) / np.sum(np.log(10) * (bright - COMPLETE_LOG_L))
        sfr = SFR_PER_LHA * np.sum(10**log_l)
        resolution = json.load(open(os.path.join(derived, "halpha.json")))["resolutionPc"]
        resolved = (size > 0.75 * resolution) & (log_l > COMPLETE_LOG_L)
        sizes.extend(np.log10(size[resolved]))
        size_l.extend(log_l[resolved])
        luminosities.extend(bright)
        arm_text = "-"
        curve_path = os.path.join(structures, f"dust-{galaxy}.json")
        if os.path.exists(curve_path):
            with open(curve_path) as handle:
                curves = json.load(handle)["curves"]
            keep = log_l > COMPLETE_LOG_L
            turned = arm_offsets(curves, x[keep], z[keep], data["discRadiusPc"])
            if len(turned):
                offsets.extend(turned)
                arm_text = f"{np.median(turned):+5.0f}  {np.mean(turned > 0):.2f}"
        print(
            f"{galaxy:9s} {len(rows):6d}  {slope:5.2f}  {len(bright) / sfr:9.0f}  {sfr:5.2f}  "
            f"{data['digFraction']:.2f}  {arm_text}"
        )
    bright = np.array(luminosities)
    print("pooled slope", round(float(1 + len(bright) / np.sum(np.log(10) * (bright - COMPLETE_LOG_L))), 2))
    b, a = np.polyfit(np.array(size_l) - 38, sizes, 1)
    scatter = np.std(np.array(sizes) - (a + b * (np.array(size_l) - 38)))
    print(f"log r/pc = {a:.2f} + {b:.2f} (log L - 38), scatter {scatter:.2f} dex, n {len(sizes)}")
    if offsets:
        o = np.array(offsets)
        print(
            f"arm offset pc: median {np.median(o):+.0f}, quartiles {np.percentile(o, 25):+.0f} "
            f"{np.percentile(o, 75):+.0f}, downstream {np.mean(o > 0):.2f}, n {len(o)}"
        )


if __name__ == "__main__":
    main(*sys.argv[1:4])
