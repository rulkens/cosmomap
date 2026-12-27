#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
laneControl.py: the lane measure against a synthetic galaxy with known lanes, carrying a real
galaxy's radial light and colour, knot flux, mottling and sky noise.
Usage: uv run --script laneControl.py <wideSeed.json> <derivedDir> <randomSeed>...
"""

import json
import os
import sys

import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from laneMeasure import TUNED_PX_PC, Grid, lanes, measure  # noqa: E402
from laneTargets import photo_on_disc  # noqa: E402


def synthetic(grid, real, valid, g, r, seed):
    """A random spiral with lanes of known optical depth, as g and r with and without them."""
    rng = np.random.default_rng(seed)
    arms = int(rng.integers(2, 4))
    pitch = np.radians(rng.uniform(12, 28))
    width, strength = rng.uniform(180, 400), rng.uniform(0.35, 0.8)
    turn = rng.uniform(0, 2 * np.pi)
    theta = np.arctan2(grid.z, grid.x) + turn
    log_r = np.log(np.maximum(grid.radius, 0.03))
    pixel_pc = TUNED_PX_PC / grid.u
    rings = np.clip((grid.radius * 100).astype(int), 0, 99)

    def profile(value):
        median = [np.median(value[valid & (rings == i)]) if (valid & (rings == i)).any() else 0 for i in range(100)]
        return np.interp(grid.radius * 100 - 0.5, np.arange(100), median)

    def field(sigma, spread):
        noise = nd.gaussian_filter(rng.standard_normal((grid.n, grid.n)), sigma)
        return spread * noise / noise.std()

    base, base_gr = profile((g + r) / 2), profile(real["ref"])
    phase = arms * (theta - log_r / np.tan(pitch))
    arm = 1 + 0.7 * np.cos(phase)

    def ridge(offset, width_pc, count, angle):
        ph = theta - log_r / np.tan(angle) - offset
        apart = np.abs(np.mod(ph * count + np.pi, 2 * np.pi) - np.pi) / count
        d = apart * grid.radius * np.sin(angle) * grid.n / 2
        return np.exp(-0.5 * (d / (width_pc / pixel_pc / 2.355)) ** 2)

    patch = np.clip(1 + field(8, 0.3), 0.2, 2)
    tau = strength * ridge(0.9 / arms, width, arms, pitch)
    tau += 0.45 * strength * ridge(rng.uniform(0, 1), 0.55 * width, int(rng.integers(6, 12)), np.radians(rng.uniform(35, 55)))
    tau *= patch * ((grid.radius > 0.08) & (grid.radius < 0.75))
    light = base * arm * np.exp(field(3, 0.09))
    excess = np.maximum((g + r) / 2 - real["env"], 0)
    cand = np.flatnonzero((valid & (grid.radius < 0.75) & (np.cos(phase) > 0.7)).ravel())
    weight = base.ravel()[cand]
    knots = np.zeros(grid.n**2)
    picks = rng.choice(cand, int(rng.integers(1500, 4000)), p=weight / weight.sum())
    np.add.at(knots, picks, rng.lognormal(0, 1, picks.size))
    knots = nd.gaussian_filter(knots.reshape(grid.n, grid.n), grid.px(2.2))
    knots *= excess[real["knot"] & valid].sum() / knots.sum()
    lum = (g + r) / 2
    rim = valid & (grid.radius > 0.85)
    rest = lum - nd.median_filter(lum, 7)
    sky = 1.4826 * np.median(np.abs(rest[rim]))

    def bands(dust_on):
        out = []
        for band, k in ((0, 1.17), (1, 0.87)):
            share = [2 * q / (1 + q) if band == 0 else 2 / (1 + q) for q in (10 ** (-0.4 * base_gr), 10 ** (-0.04))]
            seen = 0.2 + 0.8 * np.exp(-k * tau * dust_on)
            value = nd.gaussian_filter(light * share[0] * seen + knots * share[1], grid.px(1))
            out.append((value + field(0.7, sky)).astype(np.float32))
        return out

    params = dict(arms=arms, pitchDeg=round(float(np.degrees(pitch)), 1), laneWidthPc=round(width), laneTau=round(strength, 2))
    return params, tau, bands(1), bands(0)


def main(seed_path, derived, *seeds):
    with open(seed_path) as handle:
        entry = json.load(handle)[0]
    radius_kpc = np.radians(entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 3600)
    grid = Grid(radius_kpc * entry["distanceMpc"] * 1000)
    g, r, valid, _, faint = photo_on_disc(grid, entry, derived)
    real = measure(grid, g, r, valid, faint)
    near = valid & (grid.radius > 0.1) & (grid.radius < 0.7)
    for seed in map(int, seeds):
        params, tau, dusty, clean = synthetic(grid, real, valid, g, r, seed)
        truth = nd.gaussian_filter(tau, grid.px(1.5))
        lane = truth > 0.12
        for name, run in (("raw", measure), ("final", lanes)):
            found = run(grid, *dusty, valid, faint)["amount"]
            empty = run(grid, *clean, valid, faint)["amount"]
            cut = np.percentile(found[near], 100 - 100 * lane[near].mean())
            mine = found > max(cut, 1e-6)
            print(
                f"seed {seed} {params} {name}: correlation {np.corrcoef(found[near], truth[near])[0, 1]:.2f}, "
                f"true lanes found {mine[lane & near].mean():.2f}, marked that is true {lane[mine & near].mean():.2f}, "
                f"no-dust cells at lane strength {(empty[near] > max(cut, 1e-6)).mean():.3f}"
            )


if __name__ == "__main__":
    main(*sys.argv[1:])
