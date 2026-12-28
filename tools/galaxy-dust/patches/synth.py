"""A dust pattern for a drawn galaxy, quilted from measured patches (Efros and Freeman 2001: guided
texture transfer, minimum-error boundary cuts). Each patch is turned, mirrored and bent so its arm
matches the arm under it; pixels are copied, never averaged. Square 100 pc cells throughout."""
import numpy as np
from scipy import ndimage
import light

BLOCK, OVERLAP = 40, 14          # cells
DRAWN, KEPT = 5000, 250          # source centres tried per block; those whose arm fits go on to the overlap
UNFILLED = 1e3
FEATHER = 2                     # cells: half the width light is eased over, across the dust's seam
SHARP = ('young',)              # copied channels resampled cubically, so that a cluster keeps its peak
TOLERANCE = 1.08                 # pick at random among candidates this close to the best
ARM, TURN, RADIUS, REUSE, LEVEL, ONARM = 14.0, 1.5, 0.6, 1.5, 2.0, 14.0
# the pattern's usual strength (square root) across an arm, in widths from its middle, + outward
ACROSS = (-4, -2, -0.6, 0, 0.6, 2, 4), (0.75, 0.75, 1.2, 1.3, 0.9, 0.7, 0.75)
FAINT = 0.4                      # of a galaxy's median lane column: below it the map is noise and stripes
SHARPEST = 1 / 25                # per cell: arms are not bent tighter than a 2.5 kpc radius
# kpc of each source's centre that is never copied: nuclei, masked holes
CENTRE = 1.2
# Amounts, at r/R = AT, measured on 53 spiral documents (dust column over its disc mean; top quarter over
# bottom quarter of a ring at 1 kpc) and, for FLOOR, set so the spread of ln A_V below 1 kpc is that of the
# 100 pc JWST columns (0.75 inside to 1.0 at half radius). CONTRAST asks above the measured median inside,
# where a thick crude arm delivers about 0.8 of it.
AT = (0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95, 1.0)
PROFILE = (2.4, 2.5, 3.1, 1.5, 0.81, 0.41, 0.16, 0.06, 0.023, 0.009, 0)
CONTRAST = (2.0, 2.4, 2.5, 2.6, 2.7, 2.7, 2.7, 2.9, 3.0, 3.0, 3.0)
FLOOR = (0.2, 0.15, 0.1, 0.08, 0.05, 0.05, 0.08, 0.1, 0.1, 0.1, 0.1)
ENVELOPE_SIGMA = 8.5             # cells: the blur of the painted arms that the measured contrast is set on
LANE_SIGMA, LANE_GAIN = 1.5, 0.8   # painted lanes as narrow as this (cells) are kept, this much deeper
# how much of the pattern's lane contrast shows, by r/R: the photos have no lanes to speak of past 0.6
ARM_LANES = (1, 1, 1, 1, 0.95, 0.8, 0.65, 0.5, 0.35, 0.25, 0.25)
BETWEEN_LANES = (0.75, 0.8, 0.65, 0.35, 0.1, 0.05, 0.03, 0.02, 0.02, 0.02, 0.02)
STREAK = 3           # cells each way along the flow that a between-arm cell is averaged over
# the column's tail over the mean inside .7R, by r/R: squeezed from the knee up under the ceiling. The
# 90th and 99.5th percentiles, medians of the seven measured sources, as PROFILE is their median mean.
KNEE = (6, 6, 5.4, 2.9, 1.5, 0.77, 0.26, 0.12, 0.05, 0.015, 0.015)
CEILING = (14, 12, 14, 8, 4.4, 1.8, 0.76, 0.26, 0.12, 0.05, 0.05)


def geometry_of(channels, filaments=None):
    """ln r, flow direction (double angle), signed distance, the flow's curvature, winding sign. The flow
    is the arm's direction near an arm; away from one it is what `filaments` (the measured pattern) runs
    along, or without it the spiral of the arms' median pitch."""
    lnr, c2, s2, dist = (channels[i] for i in (3, 4, 5, 6))
    near = np.abs(dist) < 0.25
    wind = np.sign(np.median((channels[8] * c2 - channels[7] * s2)[near])) if near.any() else 1.0
    if filaments is not None:
        gy, gx = np.gradient(ndimage.gaussian_filter(filaments, 1.0))
        xx, yy, xy = (ndimage.gaussian_filter(m, 7) for m in (gx * gx, gy * gy, gx * gy))
        strength = np.minimum(3 / (xx + yy + 1e-9), 1e9)
        oc, os_ = (yy - xx) * strength, -2 * xy * strength
        over = np.maximum(np.hypot(oc, os_), 1)
        oc, os_ = oc / over, os_ / over
    else:
        h, w = dist.shape
        y, x = np.mgrid[0:h, 0:w]
        azimuth = np.arctan2((y + 0.5) * 2 / h - 1, (x + 0.5) * 2 / w - 1)
        r = np.hypot((y + 0.5) * 2 / h - 1, (x + 0.5) * 2 / w - 1)
        offset = np.mod(0.5 * np.arctan2(s2, c2) - azimuth, np.pi)
        pitch = np.median(offset[near & (r > 0.1)]) if (near & (r > 0.1)).any() else np.pi / 2 + 0.3 * wind
        oc, os_ = np.cos(2 * (azimuth + pitch)), np.sin(2 * (azimuth + pitch))
    arm = np.exp(-(dist / 0.4) ** 2)
    c2, s2 = arm * c2 + (1 - arm) * oc, arm * s2 + (1 - arm) * os_
    a = 0.5 * np.arctan2(s2, c2)
    sc, ss = (ndimage.gaussian_filter(f(2 * a), 3, mode='nearest') for f in (np.cos, np.sin))
    norm = np.maximum(sc ** 2 + ss ** 2, 0.2)
    gy, gx = (0.5 * (sc * np.gradient(ss, axis=k) - ss * np.gradient(sc, axis=k)) / norm for k in (0, 1))
    bend = np.clip(gx * np.cos(a) + gy * np.sin(a), -SHARPEST, SHARPEST)
    # c2, s2 keep their length: how much the source says about direction there
    return dict(lnr=lnr * 3, c2=c2, s2=s2, dist=dist, bend=bend, wind=wind)


def winding(channels):
    """+1 where the arms wind with azimuth, -1 against it: the side of pi/2 their median offset is on."""
    c2, s2, dist = (channels[i] for i in (4, 5, 6))
    h, w = dist.shape
    y, x = np.mgrid[0:h, 0:w]
    dx, dy = (x + 0.5) * 2 / w - 1, (y + 0.5) * 2 / h - 1
    r = np.hypot(dx, dy)
    near = (np.abs(dist) < 0.25) & (r > 0.1) & (r < 0.7)
    offset = np.mod(0.5 * np.arctan2(s2, c2) - np.arctan2(dy, dx), np.pi)
    return 1.0 if not near.any() or np.median(offset[near]) > np.pi / 2 else -1.0


class Library:
    def __init__(self, galaxies, light=None):
        """`light(name)`, if given, returns the source's light detail on its dust grid; only sources it
        knows are kept, and each block copies their channels with its dust."""
        fields = {k: [] for k in ('v', 'level', 'c2', 's2', 'dist', 'bend', 'lnr', 'inside')}
        extras = []
        centres, winds, bases, widths, names, base = [], [], [], [], [], 0
        for name, galaxy in sorted(galaxies.items()):
            own = light(name) if light else {}
            inside = galaxy['footprint']
            v = np.sqrt(galaxy['pattern'].clip(0)) * inside
            # netpaint's channels 3..8; the three crude maps before them are not read
            channels = np.concatenate([np.zeros((3, *inside.shape), np.float32), galaxy['channels']])
            geo = geometry_of(channels, v)
            geo['wind'] = winding(channels)  # measured galaxies carry no feathers to read it from
            geo['v'] = v
            holes = ndimage.maximum_filter(geo['v'], 9) == 0
            inside = inside & ~holes & (geo['lnr'] > np.log(CENTRE))
            local = ndimage.gaussian_filter(galaxy['lane'], 8)
            inside &= local > FAINT * np.median(local[inside])
            geo['level'] = ndimage.gaussian_filter(geo['v'], 5, mode='nearest')
            geo['inside'] = inside
            h, w = inside.shape
            y, x = np.nonzero(ndimage.distance_transform_edt(np.pad(inside, 1))[1:-1, 1:-1] > 0.45 * BLOCK)
            if not len(y):
                continue
            for k in fields:
                fields[k].append(np.asarray(geo[k], np.float32).ravel())
            extras.append({k: np.asarray(m, np.float32).ravel() for k, m in own.items()})
            centres.append(np.stack([x, y, np.full(len(x), len(names))], 1))
            winds.append(geo['wind']), bases.append(base), widths.append((w, h)), names.append(name)
            base += h * w
        self.f = {k: np.concatenate(v) for k, v in fields.items()}
        self.extra = {k: np.concatenate([e[k] for e in extras]) for k in extras[0]}
        self.centres = np.concatenate(centres)
        self.wind, self.base, self.size = np.array(winds), np.array(bases), np.array(widths)
        self.names = names

    def index(self, galaxy, x, y):
        w, h = self.size[galaxy, 0], self.size[galaxy, 1]
        xi, yi = np.rint(x).astype(np.int64), np.rint(y).astype(np.int64)
        out = (xi < 0) | (yi < 0) | (xi >= w) | (yi >= h)
        return self.base[galaxy] + np.clip(yi, 0, h - 1) * w + np.clip(xi, 0, w - 1), out


def warp(lib, chosen, ux, uy, target):
    """Source positions of target offsets (ux, uy), one row per candidate. chosen: galaxy, centre,
    flip (0 or pi) per candidate."""
    g, cx, cy, flip = chosen
    at = lib.base[g] + cy * lib.size[g, 0] + cx
    a_s = 0.5 * np.arctan2(lib.f['s2'][at], lib.f['c2'][at]) + flip
    mirror = np.where(lib.wind[g] != target['wind'], -1.0, 1.0)
    a_t = target['a']
    s = ux * np.cos(a_t) + uy * np.sin(a_t)
    n = -ux * np.sin(a_t) + uy * np.cos(a_t)
    k_s = lib.f['bend'][at] * np.where(np.cos(a_s) < 0, -1.0, 1.0) * mirror
    n = n + (k_s - target['bend'])[:, None] * np.clip(s, -25, 25)[None] ** 2 / 2
    n = n * mirror[:, None]
    ca, sa = np.cos(a_s)[:, None], np.sin(a_s)[:, None]
    return cx[:, None] + s[None] * ca - n * sa, cy[:, None] + s[None] * sa + n * ca, a_s, mirror


def mismatch(lib, chosen, ux, uy, target, want):
    """Cost of each candidate's arm coordinates against the target's at the offsets (ux, uy)."""
    x, y, a_s, mirror = warp(lib, chosen, ux, uy, target)
    i, out = lib.index(chosen[0][:, None], x, y)
    weight = np.exp(-(want['dist'] / 0.45) ** 2) + 0.15
    weight /= weight.sum()
    cost = ARM * ((lib.f['dist'][i] - want['dist']) ** 2 * weight).sum(1)
    # the source's direction as it lands in the target
    phi = (a_s - mirror * target['a'])[:, None]
    b = 0.5 * np.arctan2(lib.f['s2'][i], lib.f['c2'][i])
    landed = mirror[:, None] * (b - phi)
    cost += TURN * ((1 - np.cos(2 * landed) * want['c2'] - np.sin(2 * landed) * want['s2']) * weight).sum(1)
    cost += RADIUS * ((lib.f['lnr'][i] - want['lnr']) ** 2).mean(1)
    cost += LEVEL * (((lib.f['level'][i] - np.interp(want['dist'] * 4, *ACROSS)) ** 2) * weight).sum(1)
    arm = np.exp(-(want['dist'] / 0.3) ** 2)
    if arm.sum() > 20:           # an arm crosses the block: it must not break there
        cost += ONARM * (((lib.f['level'][i] - 1.3) ** 2) * arm).sum(1) / arm.sum()
    cost += 100 * (out | (lib.f['inside'][i] < 0.5)).mean(1)
    return cost, i


def dust(channels, pattern, radius_kpc):
    """-> (h, w) dust column, mean 1 inside 0.7 R. The measured profile, with the crude dust's arms at the
    measured contrast, times the pattern at every scale of its own; only each ring's arm and between-arm
    means are held."""
    r = np.exp(channels[3] * 3) / radius_kpc
    blur = lambda m: ndimage.gaussian_filter(m, ENVELOPE_SIGMA, mode='nearest')
    painted = np.maximum(channels[2] ** 2 - 1e-4, 0)
    arms = blur(painted)
    bins = np.clip((r * 10).astype(int), 0, 9)
    mid = np.arange(10) / 10 + 0.05
    mean, power, norm = np.ones(10), np.zeros(10), np.ones(10)
    for b in range(10):
        ring = np.sort(arms[(bins == b) & (r <= 1)])
        if len(ring) < 4 or ring.mean() <= 0:
            continue
        q = len(ring) // 4
        spread = ring[-q:].mean() / max(ring[:q].mean(), ring.mean() * 0.02)
        mean[b] = ring.mean()
        power[b] = min(np.log(np.interp(mid[b], AT, CONTRAST)) / np.log(spread), 3) if spread > 1.02 else 0
        norm[b] = (np.maximum(ring / mean[b], 0.05) ** power[b]).mean()
    at = lambda v: np.interp(r, mid, v)
    envelope = np.interp(r, AT, PROFILE) * np.maximum(arms / at(mean), 0.05) ** at(power) / at(norm) * (r < 1)
    # the painted lane stays long and narrow, which the wide blur alone would melt into blobs
    narrow = ndimage.gaussian_filter(painted, LANE_SIGMA, mode='nearest')
    envelope *= 1 + LANE_GAIN * np.maximum(narrow - arms, 0) / np.maximum(at(mean), 1e-9)
    lane = (pattern + np.interp(r, AT, FLOOR)) * (r < 1)
    on_arm = np.exp(-(channels[6] / light.HELD) ** 2)
    # between the arms only what runs some way along the flow stays: a lone fleck averages out
    lane = on_arm * lane + (1 - on_arm) * streak(lane, 0.5 * np.arctan2(channels[5], channels[4]))
    bins = np.clip((r * 20).astype(int), 0, 19)
    usual = np.bincount(bins[r < 1], lane[r < 1], 20) / np.maximum(np.bincount(bins[r < 1], None, 20), 1)
    of = lane / np.maximum(np.interp(r, np.linspace(0.025, 0.975, 20), usual), 1e-6)
    contrast = on_arm * np.interp(r, AT, ARM_LANES) + (1 - on_arm) * np.interp(r, AT, BETWEEN_LANES)
    shaped = envelope * np.maximum(1 + contrast * (of - 1), 0)
    out = light.hold(light.hold(shaped, envelope, r, channels[6]), envelope, r, channels[6]) * (r < 1)
    out /= out[r < 1].mean()
    knee, ceiling = np.interp(r, AT, KNEE), np.interp(r, AT, CEILING)
    out = np.where(out > knee, knee + (ceiling - knee) * np.tanh((out - knee) / (ceiling - knee)), out)
    return (out / out[r < 0.7].mean()).astype(np.float32)


def streak(m, angle):
    """The mean of `m` over STREAK cells each way along `angle`, edges held."""
    y, x = np.mgrid[0:m.shape[0], 0:m.shape[1]].astype(np.float32)
    dx, dy = np.cos(angle), np.sin(angle)
    return sum(ndimage.map_coordinates(m, [y + k * dy, x + k * dx], order=1, mode='nearest')
               for k in range(-STREAK, STREAK + 1)) / (2 * STREAK + 1)


def cut(error):
    """Minimum-error path down an (h, w) overlap; -> mask of the cells on the new patch's side."""
    h, w = error.shape
    total = error.copy()
    for r in range(1, h):
        p = np.pad(total[r - 1], 1, constant_values=np.inf)
        total[r] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    path = np.empty(h, int)
    path[-1] = total[-1].argmin()
    for r in range(h - 2, -1, -1):
        lo = max(path[r + 1] - 1, 0)
        path[r] = lo + total[r, lo:path[r + 1] + 2].argmin()
    return np.arange(w)[None] >= path[:, None]


def seam_error(gap, was):
    """The cut's cost. A row filled only partly keeps its path on filled cells, else the edge of what
    was there would stay as a straight line."""
    return np.where(was, gap, np.where(was.any(1, keepdims=True), UNFILLED, 0))


def synthesise(lib, channels, seed, picks=None, extra=None):
    """-> (h, w) pattern over the disc, and (h, w) of which block each cell was copied for. `picks`, a
    list, gets each block's (top, left, galaxy, x, y, flip) in padded cells."""
    rng = np.random.default_rng(seed)
    geo = geometry_of(channels)
    h, w = geo['dist'].shape
    step = BLOCK - OVERLAP
    off = rng.integers(0, step, 2)
    H, W = h + 2 * BLOCK, w + 2 * BLOCK
    pad = lambda m: np.pad(m, BLOCK, mode='edge')
    geo_p = {k: pad(geo[k]) for k in ('c2', 's2', 'dist', 'lnr', 'bend')}
    yy, xx = np.mgrid[0:h, 0:w]
    disc = pad((np.hypot((xx + 0.5) * 2 / w - 1, (yy + 0.5) * 2 / h - 1) < 1.02))
    disc[:BLOCK], disc[-BLOCK:], disc[:, :BLOCK], disc[:, -BLOCK:] = False, False, False, False
    v, filled = np.zeros((H, W), np.float32), np.zeros((H, W), bool)
    owner = np.full((H, W), -1)
    others = {k: np.zeros((H, W), np.float32) for k in lib.extra}
    used = np.zeros(len(lib.f['v']), np.float32)
    oy, ox = np.mgrid[0:BLOCK, 0:BLOCK]
    ux, uy = (m.ravel().astype(np.float32) - (BLOCK - 1) / 2 for m in (ox, oy))
    coarse = (oy.ravel() % 7 == 2) & (ox.ravel() % 7 == 2)
    block = 0
    for top in range(BLOCK - off[0] - OVERLAP, H - BLOCK, step):
        for left in range(BLOCK - off[1] - OVERLAP, W - BLOCK, step):
            here = (slice(top, top + BLOCK), slice(left, left + BLOCK))
            if not disc[here].any():
                continue
            block += 1
            mid = (top + BLOCK // 2, left + BLOCK // 2)
            a = 0.5 * np.arctan2(geo_p['s2'][mid], geo_p['c2'][mid])
            target = dict(a=a, bend=geo_p['bend'][mid], wind=geo['wind'])
            want = {k: geo_p[k][here].ravel() for k in ('c2', 's2', 'dist', 'lnr')}
            pick = lib.centres[rng.integers(0, len(lib.centres), DRAWN)]
            pick = np.concatenate([pick, pick])
            flip = np.repeat([0.0, np.pi], DRAWN)
            chosen = (pick[:, 2], pick[:, 0], pick[:, 1], flip)
            first, _ = mismatch(lib, chosen, ux[coarse], uy[coarse], target, {k: m[coarse] for k, m in want.items()})
            keep = np.argsort(first)[:KEPT]
            chosen = tuple(c[keep] for c in chosen)
            cost, i = mismatch(lib, chosen, ux, uy, target, want)
            cost += REUSE * used[i].mean(1)
            known = filled[here].ravel()
            if known.any():
                patch = lib.f['v'][i[:, known]]
                old = v[here].ravel()[known]
                cost += ((patch - old) ** 2).mean(1) / 0.25
            good = np.nonzero(cost <= cost.min() * TOLERANCE)[0]
            best = rng.choice(good)
            one = tuple(c[best:best + 1] for c in chosen)
            x, y, _, _ = warp(lib, one, ux, uy, target)
            if picks is not None:
                picks.append([top, left, *(float(c[0]) for c in one)])
            g = one[0][0]
            gw, gh = lib.size[g]
            source = lib.f['v'][lib.base[g]:lib.base[g] + gw * gh].reshape(gh, gw)
            new = ndimage.map_coordinates(source, [y[0], x[0]], order=3, mode='mirror').reshape(BLOCK, BLOCK).clip(0)
            take = np.ones((BLOCK, BLOCK), bool)
            old, was = v[here], filled[here]
            gap = (new - old) ** 2
            paths = {}
            if was[:, :OVERLAP].any():
                paths[1] = cut(seam_error(gap[:, :OVERLAP], was[:, :OVERLAP]))
                take[:, :OVERLAP] &= paths[1]
            if was[:OVERLAP].any():
                paths[0] = cut(seam_error(gap[:OVERLAP].T, was[:OVERLAP].T))
                take[:OVERLAP] &= paths[0].T
            take |= ~was
            # light has no edge to cut along, so it is eased over the dust's seam
            share = np.ones((BLOCK, BLOCK), np.float32)
            for axis, seamed in ((1, was[:, :OVERLAP].any()), (0, was[:OVERLAP].any())):
                if seamed:
                    mask = paths[axis]
                    # from all old to all new inside the overlap, or a seam hugging a side leaves a straight step
                    first = np.clip(mask.argmax(1), FEATHER, OVERLAP - FEATHER - 1)
                    ramp = np.clip((np.arange(OVERLAP)[None] - first[:, None] + 0.5) / (2 * FEATHER) + 0.5, 0, 1)
                    if axis == 1:
                        share[:, :OVERLAP] *= ramp
                    else:
                        share[:OVERLAP] *= ramp.T
            # the block up and to the right is already there, so this one's right edge ends on it
            if left + BLOCK < W:
                share[filled[top:top + BLOCK, left + BLOCK]] *= np.clip((BLOCK - np.arange(BLOCK) - 0.5) / (2 * FEATHER), 0, 1)
            share = np.where(was, share, 1)
            v[here] = np.where(take, new, old)
            for k, m in lib.extra.items():
                source = m[lib.base[g]:lib.base[g] + gw * gh].reshape(gh, gw)
                copied = ndimage.map_coordinates(source, [y[0], x[0]], order=3 if k in SHARP else 1,
                                                 mode='mirror').reshape(BLOCK, BLOCK)
                if k in SHARP:
                    copied = copied.clip(0)
                others[k][here] = share * copied + (1 - share) * others[k][here]
            filled[here] = True
            owner[here][take] = block
            np.add.at(used, i[best][take.ravel()], 1.0)
    inner = (slice(BLOCK, BLOCK + h), slice(BLOCK, BLOCK + w))
    pattern = v[inner] ** 2
    pattern /= pattern[filled[inner]].mean()
    if extra is not None:
        extra.update({k: m[inner] for k, m in others.items()})
    return pattern.astype(np.float32), owner[inner]

