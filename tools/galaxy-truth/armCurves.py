"""Galaxy Zoo: 3D volunteer outlines -> arm centre lines with local widths, in the deprojected disc frame."""
import json
import warnings
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from astropy.wcs.utils import proj_plane_pixel_scales
from scipy import ndimage
from skimage.draw import polygon as fillpoly
from skimage.morphology import skeletonize, remove_small_objects

N, EXT = 441, 1.1               # disc grid: N px over [-EXT, EXT] disc radii
PX = 2 * EXT / (N - 1)
AZ, RINGS, RMIN, RMAX = 1536, 512, 0.02, 1.0

def toPx(v): return (np.asarray(v) + EXT) / PX

class Frame:
    def __init__(s, row, h):
        wcs = WCS(h[1].header)
        s.scale = float(proj_plane_pixel_scales(wcs)[0] * 3600)
        cx, cy = wcs.world_to_pixel_values(row['ra'], row['dec'])
        s.cx, s.cy = float(cx), float(cy)
        s.r = min(2.5 * row['th50'], 30.0)                  # arcsec; radius 1
        s.pa = np.radians(row['pa'])
        q, q0 = row['ba'], 0.2
        s.cosi = float(np.sqrt(np.clip((q*q - q0*q0) / (1 - q0*q0), 0.04, 1)))
    # image pixel (col right = west, row down = south) <-> disc (x along major, y down)
    def disc(s, col, row):
        east, north = -(col - s.cx) * s.scale / s.r, -(row - s.cy) * s.scale / s.r
        major = east*np.sin(s.pa) + north*np.cos(s.pa); minor = east*np.cos(s.pa) - north*np.sin(s.pa)
        return major, -minor / s.cosi
    def image(s, x, y):
        major, minor = x, -y * s.cosi
        east = major*np.sin(s.pa) + minor*np.cos(s.pa); north = major*np.cos(s.pa) - minor*np.sin(s.pa)
        return s.cx - east * s.r / s.scale, s.cy - north * s.r / s.scale

def volunteers(h, f):
    """One boolean disc-grid mask per volunteer who drew anything."""
    out = []
    t = h[9].data
    for rec in ([] if t is None else t):
        polys = json.loads(rec['spiral_paths'] or '[]')
        m = np.zeros((N, N), bool)
        for p in polys:
            p = np.asarray(p, float)
            if len(p) < 3: continue
            x, y = f.disc(p[:, 0], p[:, 1])
            rr, cc = fillpoly(toPx(y), toPx(x), (N, N))
            m[rr, cc] = True
        if m.sum() * PX * PX > 0.01: out.append(m)
    return out

def grid():
    a = np.linspace(-EXT, EXT, N)
    return np.meshgrid(a, a)

def sample(a, x, y, order=1):
    return ndimage.map_coordinates(a, [toPx(y), toPx(x)], order=order, cval=0)

def ridge(votes, nvol, barMask, sigma=0.022):
    """Steger ridge points of the vote map, as a one-pixel skeleton."""
    s = sigma / PX
    v = votes.astype(float)
    d = lambda oy, ox: ndimage.gaussian_filter(v, s, order=(oy, ox))
    gy, gx, hyy, hxx, hxy = d(1, 0), d(0, 1), d(2, 0), d(0, 2), d(1, 1)
    lam = 0.5*(hxx+hyy) - np.sqrt(0.25*(hxx-hyy)**2 + hxy**2)
    nx, ny = hxy, lam - hxx
    flip = np.hypot(nx, ny) < 1e-12
    nx, ny = np.where(flip, np.where(hxx <= hyy, 1, 0), nx), np.where(flip, np.where(hxx <= hyy, 0, 1), ny)
    l = np.hypot(nx, ny); nx, ny = nx/l, ny/l
    t = -(gx*nx + gy*ny) / np.where(np.abs(lam) < 1e-12, -1e-12, lam)
    on = (np.abs(t*nx) <= 0.6) & (np.abs(t*ny) <= 0.6) & (lam * s * s < -0.04 * max(nvol, 4) / 4)
    smooth = ndimage.gaussian_filter(v, s * 0.5)
    on &= smooth >= max(2.0, 0.22 * nvol)
    X, Y = grid(); R = np.hypot(X, Y)
    on &= (R > 0.1) & (R < 1.05) & ~barMask
    on = ndimage.binary_closing(on, iterations=2)
    return skeletonize(on)

def paths(skel):
    """Break the skeleton into simple pixel chains (junction pixels removed)."""
    k = np.ones((3, 3)); k[1, 1] = 0
    deg = ndimage.convolve(skel.astype(int), k.astype(int), mode='constant')
    junction = skel & (deg >= 3)
    cut = skel & ~ndimage.binary_dilation(junction, np.ones((3, 3)))
    lab, n = ndimage.label(cut, np.ones((3, 3)))
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        ys, xs = np.nonzero(lab[sl] == i)
        pts = set(zip(ys + sl[0].start, xs + sl[1].start))
        if len(pts) < 6: continue
        nb = lambda p: [(p[0]+a, p[1]+b) for a in (-1,0,1) for b in (-1,0,1) if (a or b) and (p[0]+a, p[1]+b) in pts]
        def far(a):
            prev = {a: None}; q = [a]
            for p in q:
                for c in nb(p):
                    if c not in prev: prev[c] = p; q.append(c)
            end = q[-1]; path = [end]
            while prev[path[-1]] is not None: path.append(prev[path[-1]])
            return end, path
        a, _ = far(next(iter(pts)))
        _, path = far(a)
        p = np.array(path, float)
        out.append(np.stack([p[:, 1]*PX - EXT, p[:, 0]*PX - EXT], 1))
    return out

def arclen(p): return float(np.hypot(*np.diff(p, axis=0).T).sum())

def tangent(p, end):
    q = p if end else p[::-1]
    k = min(len(q) - 1, 14)
    d = q[-1] - q[-1-k]
    return d / (np.linalg.norm(d) + 1e-9)

def join(ps, gap=0.13, cos=0.8):
    """Greedy join of chains whose ends meet with matching direction."""
    ps = sorted(ps, key=arclen, reverse=True)
    while True:
        best = None
        for i in range(len(ps)):
            for j in range(i+1, len(ps)):
                for ei in (0, 1):
                    for ej in (0, 1):
                        a, b = ps[i][-1 if ei else 0], ps[j][-1 if ej else 0]
                        dist = np.linalg.norm(b - a)
                        if dist > gap: continue
                        ta, tb = tangent(ps[i], ei), tangent(ps[j], ej)
                        align = -float(ta @ tb)
                        if align < cos: continue
                        if dist > 0.04 and float(ta @ (b - a)) / dist < 0.7: continue
                        score = dist + 0.15 * (1 - align)
                        if best is None or score < best[0]: best = (score, i, j, ei, ej)
        if best is None: return ps
        _, i, j, ei, ej = best
        a = ps[i] if ei else ps[i][::-1]
        b = ps[j][::-1] if ej else ps[j]
        ps = [p for k, p in enumerate(ps) if k not in (i, j)] + [np.concatenate([a, b])]

def resample(p, step=0.025):
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    n = max(int(s[-1] / step) + 1, 2)
    t = np.linspace(0, s[-1], n)
    q = np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)
    if n > 4: q = ndimage.gaussian_filter1d(q, 1.2, axis=0, mode='nearest')
    return q

def normals(q):
    t = np.gradient(q, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    return np.stack([-t[:, 1], t[:, 0]], 1)

OFF = np.arange(-0.3, 0.3001, 0.006)

def extents(masks, q, nrm):
    """Per volunteer and node: (lo, hi) of the drawn interval at or next to the node; nan if none."""
    pts = q[:, None, :] + OFF[None, :, None] * nrm[:, None, :]
    mid = len(OFF) // 2
    lo = np.full((len(masks), len(q)), np.nan); hi = lo.copy()
    for j, m in enumerate(masks):
        v = sample(m.astype(np.float32), pts[..., 0], pts[..., 1], 0) > 0.5
        for i in range(len(q)):
            idx = np.nonzero(v[i])[0]
            if not len(idx): continue
            c = idx[np.argmin(np.abs(idx - mid))]
            if abs(OFF[c]) > 0.035: continue
            a = c
            while a > 0 and v[i, a-1]: a -= 1
            b = c
            while b < len(OFF)-1 and v[i, b+1]: b += 1
            if a == 0 or b == len(OFF)-1: continue          # unbounded: several arms in one blob
            lo[j, i], hi[j, i] = OFF[a] - 0.003, OFF[b] + 0.003
    return lo, hi

def arms(masks, barMask):
    n = len(masks)
    if n < 3: return []
    votes = np.sum(masks, axis=0)
    chains = join([c for c in paths(ridge(votes, n, barMask)) if len(c) > 5])
    out = []
    for c in sorted(chains, key=arclen, reverse=True):
        if arclen(c) < 0.25: continue
        q = resample(c)
        lo, hi = extents(masks, q, normals(q))
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            shift = np.nan_to_num(np.nanmedian((lo + hi) / 2, axis=0))
        q = q + ndimage.gaussian_filter1d(np.clip(shift, -0.05, 0.05), 2, mode='nearest')[:, None] * normals(q)
        nrm = normals(q)
        lo, hi = extents(masks, q, nrm)
        w = hi - lo
        support = np.isfinite(w).sum(0) / n
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            med, q1, q3 = [np.nanpercentile(w, p, axis=0) for p in (50, 25, 75)]
        ok = np.isfinite(med) & (support >= 0.2)
        if ok.sum() < 8: continue
        a, b = np.nonzero(ok)[0][[0, -1]]
        q, nrm, med, q1, q3, support, ok = [v[a:b+1] for v in (q, nrm, med, q1, q3, support, ok)]
        i = np.arange(len(q))
        med, q1, q3 = [ndimage.gaussian_filter1d(np.interp(i, i[ok], v[ok]), 1.5, mode='nearest') for v in (med, q1, q3)]
        if arclen(q) < 0.25: continue
        if np.hypot(*q[0]) > np.hypot(*q[-1]):
            q, med, q1, q3, support = q[::-1], med[::-1], q1[::-1], q3[::-1], support[::-1]
        # drop duplicates of an already kept (longer) arm
        if any(np.mean(np.min(np.linalg.norm(q[:, None] - o['q'][None], axis=2), axis=1) < 0.06) > 0.5 for o in out):
            continue
        out.append(dict(q=q, width=med, q1=q1, q3=q3, support=support))
    return out

def matched(a, b, tol=0.07):
    """Share of the length of curves a that b also has, and b's widths at those nodes over a's."""
    if not a: return 0.0, []
    if not b: return 0.0, []
    bq = np.concatenate([c['q'] for c in b]); bw = np.concatenate([c['width'] for c in b])
    hit, n, ratios, dist = 0, 0, [], []
    for c in a:
        d = np.linalg.norm(c['q'][:, None] - bq[None], axis=2)
        k = d.argmin(1); m = d.min(1)
        hit += (m < tol).sum(); n += len(m)
        ratios += list(np.stack([c['width'][m < tol], bw[k][m < tol], m[m < tol]], 1))
    return hit / n, ratios
