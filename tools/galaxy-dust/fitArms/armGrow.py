"""
armGrow.py: an arm grown along its pitch while a ridge goes on, and the branches no start curve
covers, grown from the strongest ridge left.
"""

import numpy as np
from scipy import ndimage

import armFrame as frame
from armCurve import DS, node_scores, prominence, resample, sample_mask, smooth, solve
from armRidges import score_at

# Running score an extension must hold, and the crest over the darker flank it must show.
HOLD, PROMINENCE = 0.35, 0.1
# Extension: nodes per step, nodes without a clear ridge bridged, pitch bounds (radians).
STEP, GAP, PITCH = 8, 5, (np.radians(7), np.radians(40))
# Distance, in (angle, ln r) units, at which two arms are the same ridge.
JOIN = 0.08
# A branch: shortest length in (angle, ln r) units, median prominence and score it must show,
# the reach within which ground is already covered, and how many at most.
BRANCH_LENGTH, BRANCH_PROMINENCE, BRANCH_SCORE, COVER, BRANCHES = 0.9, 0.14, 0.45, 0.14, 12


def clear(volume, maps, lit, points):
    """Which nodes stand on a ridge one can see."""
    stands = ndimage.median_filter(prominence(maps["total"], points), 7, mode="nearest")
    score = ndimage.uniform_filter1d(node_scores(volume, points), 7)
    return (stands >= PROMINENCE) & (score >= HOLD) & (sample_mask(lit, points) > 0.5)


def trim(points, ok, start):
    """Cut what lies past `start` at the first stretch of GAP nodes without a ridge."""
    run = 0
    for i in range(start, len(points)):
        run = 0 if ok[i] else run + 1
        if run >= GAP:
            points = points[: i - GAP + 1]
            break
    end = len(points)
    while end > max(start, 4) and not ok[end - 1]:
        end -= 1
    return points[:end]


def meeting(points, others, heading):
    """The first node of `points` lying on another arm: (node, arm, its node, turn, same way)."""
    for i, point in enumerate(points):
        for key, other in others.items():
            turns = np.round((point[0] - other[:, 0]) / (2 * np.pi))
            gap = np.hypot(point[0] - other[:, 0] - 2 * np.pi * turns, point[1] - other[:, 1])
            j = int(np.argmin(gap))
            if gap[j] > JOIN:
                continue
            along = other[min(j + 3, len(other) - 1)] - other[max(j - 3, 0)]
            return i, key, j, 2 * np.pi * turns[j], along @ heading > 0.8 * np.linalg.norm(along)
    return None


def grow(volume, points, maps, others, typical, lit, sense, way=1, take=True):
    """Grow the last end of `points` (`way` +1 outward, -1 inward) while a ridge goes on. Running
    into the inner part of another arm takes it over (`take`); returns points and the arm taken."""
    covered = ~maps["masked"]
    weak = 0
    for _ in range(40):
        tail = points[-min(len(points), 25) :]
        du, dv = tail[-1] - tail[0]
        anchor = points[-4:]
        best = None
        # A steep or flat stub must not carry its own pitch out across the galaxy's arms.
        for guess in (np.arctan2(abs(dv), abs(du)), 0.6 * typical, typical, 1.6 * typical):
            pitch = np.clip(np.clip(guess, 0.6 * typical, 1.6 * typical), *PITCH)
            heading = way * np.array([np.cos(pitch) * sense, np.sin(pitch)])
            ahead = points[-1] + heading * DS * np.arange(1, STEP + 5)[:, None]
            trial = solve(volume, np.vstack([anchor, ahead]), 0.16, fixed=len(anchor))[len(anchor) :][:STEP]
            value = node_scores(volume, np.vstack([anchor, trial])).mean()
            if best is None or value > best[0]:
                best = (value, trial, heading)
        _, solved, heading = best
        r = np.exp(solved[:, 1])
        inside = (r < 0.99) & (r > 1.3 * frame.R_MIN) & (sample_mask(covered, solved) > 0.5)
        ok = inside & (sample_mask(lit, solved) > 0.5) & (node_scores(volume, np.vstack([anchor, solved]))[4:] > 0)
        hit = meeting(solved, others, heading * way)
        if hit:
            i, key, j, shift, same = hit
            other = others[key] + [shift, 0]
            if take and same and j < 0.6 * len(other):
                return np.vstack([points, solved[:i], other[min(j + 2, len(other) - 1) :]]), key
            # An arm that only branches off here is no obstacle.
            if same or j > 0.15 * len(other) or not take:
                return np.vstack([points, solved[:i]]), None
        if not ok[: STEP // 2].all():
            break
        stop = int(np.argmin(np.r_[ok, False]))
        faded = not clear(volume, maps, lit, np.vstack([anchor, solved[:stop]]))[4:].mean() > 0.5
        weak = weak + stop if faded else 0
        points = np.vstack([points, solved[:stop]])
        if stop < STEP or weak > GAP:
            break
    return points, None


def occupy(taken, points, reach=COVER):
    """Mark the cells within `reach` (ln units) of a curve."""
    stamp = np.zeros(taken.shape, bool)
    fine = resample(points, 0.01)
    rows = np.clip(((fine[:, 1] - frame.V_MIN) / frame.DV).astype(int), 0, frame.NR - 1)
    stamp[rows, np.mod((fine[:, 0] / frame.DU).astype(int), frame.NA)] = True
    cells = int(reach / frame.DV)
    yy, xx = np.mgrid[-cells : cells + 1, -cells : cells + 1]
    wide = np.pad(stamp, ((0, 0), (cells, cells)), mode="wrap")
    wide = ndimage.binary_dilation(wide, structure=yy**2 + xx**2 <= cells**2)
    return taken | wide[:, cells:-cells]


def branches(volume, maps, curves, typical, lit, sense):
    """Ridges that no curve covers, grown both ways from the best cell left."""
    taken = np.zeros((frame.NR, frame.NA), bool)
    for points in curves.values():
        taken = occupy(taken, points)
    heading = np.array([np.cos(typical) * sense, np.sin(typical)])
    u, v = np.meshgrid((np.arange(frame.NA) + 0.5) * frame.DU, np.log(frame.ring_radius()))
    seeds = score_at(volume, u, v, np.arctan2(heading[1], heading[0]))
    seeds = ndimage.gaussian_filter(seeds, 3, mode=("nearest", "wrap"))
    seeds[(v < np.log(0.1)) | (v > np.log(0.85)) | ~(lit > 0.5) | maps["masked"]] = 0
    found, others = [], dict(curves)
    for _ in range(200):
        open_seeds = np.where(taken, 0, seeds)
        if len(found) >= BRANCHES or open_seeds.max() < BRANCH_SCORE:
            break
        row, column = np.unravel_index(np.argmax(open_seeds), seeds.shape)
        seed = np.array([u[row, column], v[row, column]])
        points = solve(volume, seed + heading * DS * np.arange(-4, 5)[:, None], 0.1)
        points, _ = grow(volume, points, maps, others, typical, lit, sense, 1, take=False)
        points, _ = grow(volume, points[::-1], maps, others, typical, lit, sense, -1, take=False)
        points = smooth(resample(points[::-1]), 2)
        seeds[max(row - 8, 0) : row + 9, np.arange(column - 8, column + 9) % frame.NA] = 0
        ok = clear(volume, maps, lit, points)
        if not ok.any():
            continue
        first = int(np.argmax(ok))
        points, ok = points[first:], ok[first:]
        points = trim(points, ok, 0)
        if len(points) * DS < BRANCH_LENGTH or sample_mask(taken, points).mean() > 0.3:
            continue
        if np.median(prominence(maps["total"], points)) < BRANCH_PROMINENCE:
            continue
        if np.median(node_scores(volume, points)) < BRANCH_SCORE:
            continue
        found.append(points)
        others[f"branch{len(found)}"] = points
        taken = occupy(taken, points)
    return found
