#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
buildSharpDust.py: a galaxy's full-disc dust column from its clean sources, without a frame edge.
The level is the wide map's alone; the detail is JWST's inside its footprint, and outside it the
wide map's (or, for a photo, the starlight's arms) with the optical lanes added.
Writes <galaxyDustDir>/<id>/derived/sharp.f32 (512 rings x 1536, mean 1).
Usage: uv run --script buildSharpDust.py <extentDir> <galaxyDustDir> <id>...
"""

import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(HERE)
sys.path[:0] = [HERE, TOOLS, os.path.join(TOOLS, "donors")]
import buildFullExtentMaps as full  # noqa: E402
import extractGalaxyDust as dust  # noqa: E402

SEED = os.path.join(TOOLS, "..", "..", "data", "seeds", "galaxy_dust.seed.json")
# Cells: the level's blur, and the feather of the footprint's edge; a cell is 0.0076 r across.
LEVEL, FEATHER = 10, 14
# Its F770W is noise inside the frame, smoothed or not.
NO_JWST = ["ic5332"]
# How far the optical lanes deepen the detail outside the footprint.
LANES_ON_MAP, LANES_ON_PHOTO = 1.0, 1.2
FOREGROUND = dust.foreground_mask


def blur(a, sigma):
    return nd.gaussian_filter(a, sigma, mode=("nearest", "wrap"))


def level_of(a, weight, sigma):
    top, bottom = blur(a * weight, sigma), blur(weight.astype(np.float32), sigma)
    return np.where(bottom > 1e-3, top / np.maximum(bottom, 1e-3), 0)


# A streak's half width, over the seed's: its wings reach past it.
STREAK_GROWTH = 1.5


def sample(column, x, z):
    """A log-polar column at disc points."""
    rings, turns = column.shape
    radius = np.maximum(np.hypot(x, z), dust.R_MIN)
    ring = rings * (1 - np.log(radius) / np.log(dust.R_MIN)) - 0.5
    turn = np.mod(np.arctan2(z, x), 2 * np.pi) / (2 * np.pi) * turns - 0.5
    return nd.map_coordinates(column, [np.clip(ring, 0, rings - 1), turn], order=1, mode="grid-wrap")


def across_streaks(entry, column, x, z):
    """Each detector streak (`maskBand`) filled from its two sides, so it leaves no strip of its
    own. The nucleus it crosses is kept."""
    keep = np.clip((np.hypot(x, z) - 0.06) / 0.06, 0, 1)
    for x0, z0, x1, z1, half in entry["maskBand"]:
        dx, dz = x1 - x0, z1 - z0
        length = np.hypot(dx, dz)
        nx, nz = -dz / length, dx / length
        half = STREAK_GROWTH * half
        off = (x - x0) * nx + (z - z0) * nz
        along = ((x - x0) * dx + (z - z0) * dz) / length**2
        # Each side mirrored in its own edge: texture, and no step at either.
        sides = [sample(column, x + (2 * edge - 2 * off) * nx, z + (2 * edge - 2 * off) * nz) for edge in (-half, half)]
        share = np.clip((off + half) / (2 * half), 0, 1)
        bridged = (1 - share) * sides[0] + share * sides[1]
        inside = keep * ((np.abs(off) < half) & (along > 0) & (along < 1))
        column = ((1 - inside) * column + inside * bridged).astype(np.float32)
    return column


def optical_lanes(entry_path, cut, column):
    """D1's lane target over this disc, from the cutout alone."""
    with tempfile.TemporaryDirectory() as work:
        derived = os.path.join(work, "derived")
        os.makedirs(derived)
        os.symlink(os.path.join(cut, "derived", "starless.fits"), os.path.join(derived, "starless.fits"))
        os.symlink(os.path.join(cut, "light.fits"), os.path.join(work, "light.fits"))
        column.astype(np.float32).tofile(os.path.join(derived, "column.f32"))
        np.full(column.shape, 2, np.uint8).tofile(os.path.join(derived, "source.u8"))
        script = os.path.join(TOOLS, "laneTargets", "laneTargets.py")
        out = os.path.join(work, "lane")
        subprocess.run(["uv", "run", "--script", script, entry_path, derived, out], check=True, stdout=subprocess.DEVNULL)
        return np.fromfile(os.path.join(out, "target.f32"), np.float32).reshape(column.shape)


def footprint_detail(inner, closed, level, area):
    """JWST's column over its own surroundings, for `level` (the wide map's) to multiply.
    Dust the wide map holds beyond what JWST shows here is diffuse: shared out by JWST's ratio,
    it turns the faintest specks of an empty patch into clouds."""
    mine = level_of(inner, closed, LEVEL)
    weight = area * closed
    floor = 0.05 * float(np.average(mine, weights=weight))
    # One number: the two maps hold the same dust over the footprint.
    per_jwst = float(np.average(level, weights=weight) / np.average(mine, weights=weight))
    diffuse = np.maximum(level / per_jwst - mine, floor)
    return (inner + diffuse) / (mine + diffuse)


def build(extent, dust_dir, i):
    cut = os.path.abspath(os.path.join(extent, i))
    mosaics = os.path.join(dust_dir, i)
    entry_path = os.path.join(cut, "seed.json")
    entry = json.load(open(entry_path))[0]
    dust.foreground_mask = full.donor.star_mask
    column, covered, flags, _ = dust.extract(entry, cut, mosaics)
    wide, seen, _, _ = dust.to_polar(column, covered, flags, False)
    optical = entry["method"] == "optical-attenuation"
    shape = wide.shape
    radius = dust.R_MIN ** (1 - (np.arange(shape[0]) + 0.5) / shape[0])
    angle = (np.arange(shape[1]) + 0.5) * 2 * np.pi / shape[1]
    cx, cy = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
    # JWST, straight from the mosaic onto the full disc. IC 5332's is noise at this depth: left out.
    jwst, have = np.zeros(shape, np.float32), np.zeros(shape, bool)
    if i not in NO_JWST and os.path.exists(os.path.join(mosaics, "f770w.fits")):
        sharp = next(e for e in json.load(open(SEED)) if e["id"] == i)
        sharp = dict(sharp, discRadiusPx=round(entry["discRadiusPx"] * entry["pixelScaleArcsec"] / sharp["pixelScaleArcsec"]))
        dust.foreground_mask = FOREGROUND
        c, cov, fl, _ = dust.extract(sharp, mosaics)
        jwst, m, _, _ = dust.to_polar(c, cov, fl, False)
        have = m > 0

    ring = np.broadcast_to(radius[:, None], shape)
    # The wide map's nucleus and masked stars read zero or flat: not measured, so made up from round about.
    seen = (seen > 0) & ((wide > 1e-3) | (ring > 0.1))
    wide = dust.fill(wide, seen)
    if "maskBand" in entry:
        wide = across_streaks(entry, wide, cx, cy)
        seen |= full.band_mask(entry, cx, cy)
    wide = full.fill_masked(wide, ~seen)
    # Its nucleus is over-subtracted too: nothing inside 0.08 reads under the ring at 0.08.
    core_floor = float(np.median(wide[np.argmin(abs(radius - 0.08))]))
    core = np.clip((0.1 - ring) / 0.05, 0, 1)
    wide = ((1 - core) * wide + core * np.maximum(wide, core_floor)).astype(np.float32)
    if optical:
        # Outside the footprint the photo gives no dependable column: the footprint's ring level,
        # carried out and faded, shaped by the starlight's arms.
        ref = jwst if have.any() else wide
        level = full.smooth_dust(ref, have.astype(np.float32) if have.any() else np.ones(shape, np.float32), radius)
        level = level * np.exp(-np.maximum(radius - 0.5, 0) / 0.2)
        with open(os.path.join(cut, "derived", "light.json")) as handle:
            g = json.load(handle)
        grid_shape = (g["rings"], g["az"])
        light = sum((g[k + "Max"] * (np.array(g[k]) / 255) ** 2).reshape(grid_shape) for k in ("old", "young"))
        light = nd.zoom(light, (shape[0] / g["rings"], shape[1] / g["az"]), order=1, mode="grid-wrap", grid_mode=True)
        light = blur(light.astype(np.float32), 4)
        arms = np.clip(light / np.maximum(light.mean(axis=1, keepdims=True), 1e-9), 0.4, 2.2) ** 1.5
        wide = (level[:, None] * arms / arms.mean(axis=1, keepdims=True)).astype(np.float32)
    if have.any():
        # The wide map's own nucleus is star-subtracted to nothing: there JWST gives the level too.
        annulus = have & (ring > 0.1) & (ring < 0.2)
        gain = float(np.median(wide[annulus]) / max(np.median(jwst[annulus]), 1e-6))
        core = np.clip((0.12 - ring) / 0.05, 0, 1) * have
        wide = (1 - core) * wide + core * gain * jwst
    L = level_of(wide, np.ones(shape), LEVEL)
    floor = 0.05 * float(np.average(L, weights=ring**2))
    outer = (wide + floor) / (L + floor)

    # Optical lanes: what the wide map is too soft to show.
    lane = optical_lanes(entry_path, cut, wide)
    lane = blur(lane, 1.2)
    strength = lane / max(float(np.percentile(lane[lane > 0.02], 90)) if (lane > 0.02).any() else 1, 1e-6)
    strength = np.minimum(strength, 1.5)
    K = LANES_ON_PHOTO if optical else LANES_ON_MAP
    boost = 1 + K * strength
    outer = outer * boost / np.maximum(level_of(boost, np.ones(shape), LEVEL), 1e-6)

    detail = outer
    weight = np.zeros(shape, np.float32)
    if have.any():
        closed = nd.binary_closing(np.pad(have, ((0, 0), (16, 16)), mode="wrap"), iterations=4)[:, 16:-16] | have
        inner = full.fill_masked(dust.fill(jwst, have), closed & ~have)
        inside = footprint_detail(inner, closed, L, ring**2)
        weight = np.clip(2 * blur(closed.astype(np.float32), FEATHER) - 1, 0, 1)
        weight = weight * weight * (3 - 2 * weight)
        # Same contrast on both sides: the outside's log ratio, at JWST's own blurred resolution.
        deep = closed & (weight > 0.9) & (ring > 0.1)
        spread = lambda a: float(np.std(np.log(np.clip(blur(a, 3), 0.05, 20))[deep]))
        power = float(np.clip(spread(inside) / max(spread(outer), 1e-3), 0.7, 2.0))
        outer = np.maximum(outer, 0.02) ** power
        outer /= np.maximum(level_of(outer, np.ones(shape), LEVEL), 1e-6)
        detail = weight * inside + (1 - weight) * outer
        print(i, "jwst share", round(float((have * ring**2).sum() / (ring**2 * np.ones(shape)).sum()), 3), "contrast power", round(power, 2))

    out = (L * detail).astype(np.float32)
    hidden = full.companion_mask(entry, cx, cy) if entry.get("maskDisc") else None
    if hidden is not None:
        out = full.fill_masked(out, hidden).astype(np.float32)
    # The innermost cells are slivers: round the centre a ring is one value.
    for k in np.flatnonzero(radius < 0.045):
        share = min((0.045 - radius[k]) / 0.02, 1)
        out[k] = (1 - share) * out[k] + share * out[k].mean()
    out /= float(np.average(out, weights=ring**2))
    return out.astype(np.float32)


def main(extent, dust_dir, *ids):
    for i in ids:
        folder = os.path.join(dust_dir, i, "derived")
        os.makedirs(folder, exist_ok=True)
        build(extent, dust_dir, i).tofile(os.path.join(folder, "sharp.f32"))
        print(i, "done", flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
