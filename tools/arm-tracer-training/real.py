"""Human-drawn arm curves (tools/galaxy-truth) -> the tuple a synthetic sample has.
Widths are not supervised: volunteers draw them roughly."""
import glob, json, os
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
import gen
from grid import *


def ids(truth):
    """Galaxy folders of arms/train; tune/ and heldout/ are never trained on."""
    return sorted(d for d in glob.glob(f'{truth}/arms/train/*')
                  if os.path.exists(d+'/curves.json') and os.path.exists(d+'/polar.png'))


def resample(m, c):
    """(512,1536) log-polar from r=.02 -> the network grid; same rule as inputs.load_map."""
    rg, az = m.shape; sub = 3
    u = UMIN+(np.arange(NU*sub)+.5)*DU/sub
    ring = (u-np.log(.02))/np.log(50)*rg-.5; col = (np.arange(NT*4)+.5)/(NT*4)*az-.5
    co = np.array(np.meshgrid(ring, col, indexing='ij'))
    V = map_coordinates(m*c, co, order=1, mode='grid-wrap').reshape(NU, sub, NT, 4).sum((1, 3))
    C = map_coordinates(c, co, order=1, mode='grid-wrap').reshape(NU, sub, NT, 4).sum((1, 3))
    cov = C > .5*sub*4
    return np.where(cov, V/np.maximum(C, 1e-6), 0), cov

def load(d):
    m = np.asarray(Image.open(d+'/polar.png'), dtype=float)
    c = (np.asarray(Image.open(d+'/coverage.png')) > 127).astype(float)
    v, cov = resample(m, c)
    return v, cov, json.load(open(d+'/curves.json')), json.load(open(d+'/meta.json'))


def curve_of(c):
    th = np.unwrap([n['angle'] for n in c['nodes']]); u = np.log([n['radius'] for n in c['nodes']]); w = np.array([n['width'] for n in c['nodes']])
    s = np.r_[0, np.cumsum(np.hypot(np.diff(th), np.diff(u)))]
    t = np.arange(0, s[-1], .006)
    if len(t) < 20: return None
    return gen.Curve(c['kind'], np.interp(t, s, th), np.interp(t, s, u), np.interp(t, s, w), np.ones(len(t)))

def pack(d):
    v, cov, curves, meta = load(d)
    votes, _ = resample(np.asarray(Image.open(d+'/votes_polar.png'), dtype=float)/255, np.ones((512, 1536)))
    x = np.concatenate([features(v, cov), cov[None]]).astype(np.float32)
    hm = np.zeros((2, NU, NT), np.float32); best = np.full((NU, NT), 9.0); T = np.zeros((5, NU, NT), np.float32); T[2] = np.log(.15)
    for c in curves:
        cv = curve_of(c)
        ra = cv and gen.raster(cv)
        if ra is None: continue
        sl, d_, side, j, off, tan = ra
        wl = np.clip(cv.w[j]/np.exp(cv.u[j]), .1, .6)
        k = 0 if c['kind'] == 'arm' else 1
        hm[k][sl] = np.maximum(hm[k][sl], np.exp(-.5*(d_/np.maximum(.2*wl, 1.8*DU))**2))
        upd = d_ < best[sl]
        for i, val in enumerate((off[0], off[1], np.log(wl), tan[0]**2-tan[1]**2, 2*tan[0]*tan[1])):
            T[i][sl] = np.where(upd, val, T[i][sl])
        best[sl] = np.where(upd, d_, best[sl])
    half = lambda a: .25*(a[..., 0::2, 0::2]+a[..., 1::2, 0::2]+a[..., 0::2, 1::2]+a[..., 1::2, 1::2])
    pick = lambda a: a[..., 0::2, 0::2]
    ha = np.stack([np.maximum.reduce([hm[k, 0::2, 0::2], hm[k, 1::2, 0::2], hm[k, 0::2, 1::2], hm[k, 1::2, 1::2]]) for k in (0, 1)])
    reg = np.stack([(pick(T[0])-.5*DT)/(2*DT), (pick(T[1])-.5*DU)/(2*DU), pick(T[2]), pick(T[3]), pick(T[4])])
    m = (pick(best) < 3.5*DU) & (half(cov.astype(float)) > .5)
    # volunteers leave arms out, so "no arm here" counts little, and not at all where some of them voted
    lossw = np.where(ha.max(0) > .2, 1.0, np.where(half(votes) < .12, .3, .04))*(half(cov.astype(float)) > .5)
    lossw = np.broadcast_to(lossw.astype(np.float32), (NU//2, NT//2))
    return (np.clip(x*60, -127, 127).astype(np.int8), np.clip(ha*255, 0, 255).astype(np.uint8), reg.astype(np.float16), m,
            (lossw*100).astype(np.uint8), np.zeros_like(m))
