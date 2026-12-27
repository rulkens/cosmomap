"""Where the drawn arms lie on a library galaxy's cells: netpaint's channels 3..8 (ln radius / 3, arm
direction and distance, feather direction). The painter's knots, without its painting."""
import math
import numpy as np
import torch
import torch.nn.functional as F

RMIN = 0.02          # of the frame's radius
KNOT_STEP = 0.16     # arc length of a knot in ln r + angle units
SUB = 3
FEATHER = 0.5        # radians


def knots(curve):
    """Trace nodes [{angle, radius, width}] -> evenly spaced (ln r, unwrapped angle) knots."""
    a = np.unwrap([n['angle'] for n in curve['nodes']])
    u = np.log(np.maximum([n['radius'] for n in curve['nodes']], RMIN))
    w = np.array([n['width'] for n in curve['nodes']])
    if len(a) < 2:
        return None
    if u[-1] < u[0]:
        a, u, w = a[::-1], u[::-1], w[::-1]
    s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(a), np.diff(u)))])
    n = max(3, int(round(s[-1] / KNOT_STEP)) + 1)
    q = np.linspace(0, s[-1], n)
    tensor = lambda v: torch.tensor(v, dtype=torch.float32)
    return dict(a=tensor(np.interp(q, s, a)), u=tensor(np.interp(q, s, u)),
                lw=tensor(np.log(np.clip(np.interp(q, s, w), 0.008, 0.25))), main=curve['kind'] == 'arm')


def upsample(v):
    return F.interpolate(v[None, None], size=(len(v) - 1) * SUB + 1, mode='linear', align_corners=True)[0, 0]


def points(arm):
    """An arm's curve, densified -> (points, their radii)."""
    a, r = upsample(arm['a']), torch.exp(upsample(arm['u']))
    return r[:, None] * torch.stack([torch.cos(a), torch.sin(a)], 1), r


def long_enough(arm):
    """A stub shorter than a few widths is not painted, so it must not stand in the geometry either."""
    p, _ = points(arm)
    length = (p[1:] - p[:-1]).norm(dim=1).cumsum(0)[-1]
    return float((length / (8 * torch.exp(arm['lw']).mean())).clamp(max=1) ** 2) > 0.4


def toward_arms(arms, x, y, r):
    """(3, cells): cos and sin of twice the arm direction, signed distance in widths / 4 (+ outside)."""
    P, D, W = [], [], []
    for arm in [a for a in arms if long_enough(a)] or arms:
        p, radius = points(arm)
        step = torch.cat([p[1:2] - p[:1], p[2:] - p[:-2], p[-1:] - p[-2:-1]])
        angle = 2 * torch.atan2(step[:, 1], step[:, 0])
        P.append(p)
        D.append(torch.stack([torch.cos(angle), torch.sin(angle)], 1))
        W.append(torch.maximum(torch.exp(upsample(arm['lw'] + arm['dw'])), 0.035 * radius))
    P, D, W = torch.cat(P), torch.cat(D), torch.cat(W)
    out = torch.zeros(3, len(x))
    for lo in range(0, len(x), 8192):
        q = torch.stack([x[lo:lo + 8192], y[lo:lo + 8192]], 1)
        d2 = torch.cdist(q, P) ** 2
        least, i = d2.min(1)
        sigma = 0.012 + 0.09 * r[lo:lo + 8192]
        share = torch.softmax(-(d2 - least[:, None]) / (2 * sigma[:, None] ** 2), 1)
        direction = share @ D
        side = torch.where((q * q).sum(1) >= (P[i] * P[i]).sum(1), 1.0, -1.0)
        out[0:2, lo:lo + 8192] = (direction / direction.norm(dim=1, keepdim=True).clamp_min(1e-3)).T
        out[2, lo:lo + 8192] = (side * least.sqrt() / W[i]).clamp(-4, 4) / 4
    return out


def feathers(geo, r, t):
    """(2, cells): the double angle of the feathers, the arm's direction opened further outward. Which way
    is outward follows from how this galaxy winds."""
    arm = 0.5 * torch.atan2(geo[1], geo[0])
    pitch = torch.remainder(arm - t, math.pi) - math.pi / 2    # off the circle, -90 to 90 degrees
    wind = torch.sign(pitch[(geo[2].abs() < 0.25) & (r > 0.1) & (r < 0.7)].median())
    turned = 2 * (arm + FEATHER * wind)
    return torch.stack([torch.cos(turned), torch.sin(turned)])


@torch.no_grad()
def channels(arms, side, box, kpc):
    """-> (6, h, w) half floats of the cells in `box` (y0, y1, x0, x1) of a side-wide frame."""
    y0, y1, x0, x1 = box
    x, y = (torch.arange(x0, x1) + 0.5) * 2 / side - 1, (torch.arange(y0, y1) + 0.5) * 2 / side - 1
    shape = (len(y), len(x))
    x, y = x.repeat(shape[0]), y.repeat_interleave(shape[1])
    r, t = torch.hypot(x, y).clamp_min(RMIN), torch.atan2(y, x)
    geo = torch.zeros(3, len(x))
    inside = torch.nonzero(torch.hypot(x, y) < 0.995)[:, 0]
    for part in inside.split(60000):
        geo[:, part] = toward_arms(arms, x[part], y[part], torch.hypot(x[part], y[part]).clamp_min(RMIN))
    lnr = (torch.log(r * kpc) / 3)[None]
    return torch.cat([lnr, geo, feathers(geo, r, t)]).reshape(6, *shape).half()
