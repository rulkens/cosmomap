#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow", "scikit-image"]
# ///
"""
buildGalaxyTruth.py: fetched inputs -> <raw>/truth/{arms,types,heldout}, split 60/20/20 by id hash.
Usage: uv run --script tools/galaxy-truth/buildGalaxyTruth.py data/seeds/galaxy_truth.seed.json data/raw/galaxy-truth
"""
import hashlib
import json
import os
import shutil
import sys
from collections import Counter
from glob import glob
from multiprocessing import Pool

import numpy as np
from astropy.io import fits
from PIL import Image
from scipy import ndimage

from armCurves import AZ, N, RINGS, RMAX, RMIN, Frame, arclen, arms, extents, grid, matched, normals, sample, volunteers


def split_of(i):
    h = int(hashlib.sha1(i.encode()).hexdigest(), 16) % 100
    return 'train' if h < 60 else 'tune' if h < 80 else 'heldout'

def folder(root, i):
    s = split_of(i)
    return f'{root}/heldout/arms/{i}' if s == 'heldout' else f'{root}/arms/{s}/{i}'

def image_fwhm(lum, q, nrm, width):
    """FWHM of the light crest across the curve, above the straight line between the flanking minima."""
    off = np.arange(-0.25, 0.2501, 0.005); mid = len(off) // 2
    pts = q[:, None, :] + off[None, :, None] * nrm[:, None, :]
    prof = ndimage.gaussian_filter1d(sample(lum, pts[..., 0], pts[..., 1]), 1, axis=1)
    out = np.full(len(q), np.nan)
    for i, p in enumerate(prof):
        near = np.arange(mid - 12, mid + 13)
        c = near[np.argmax(p[near])]
        reach = int(np.clip(width[i], 0.08, 0.2) / 0.005)
        l = max(c - reach, 0) + int(np.argmin(p[max(c - reach, 0):c + 1]))
        r = c + int(np.argmin(p[c:min(c + reach, len(p) - 1) + 1]))
        if l == c or r == c: continue
        base = np.interp(np.arange(len(p)), [l, r], [p[l], p[r]])
        h = p - base
        if h[c] < 3: continue
        a = c
        while a > l and h[a] > h[c] / 2: a -= 1
        b = c
        while b < r and h[b] > h[c] / 2: b += 1
        if h[a] <= h[c] / 2 and h[b] <= h[c] / 2: out[i] = (b - a) * 0.005
    return out

def one(job):
    row, work, root = job
    h = fits.open(f"{work}/gz3d/{row['file']}")
    f = Frame(row, h)
    ms = volunteers(h, f)
    X, Y = grid()
    col, rw = f.image(X, Y)
    at = lambda a: ndimage.map_coordinates(a.astype(np.float32), [rw, col], order=1, cval=0)
    bar = at(h[4].data) >= 5
    found = arms(ms, bar)
    if not found: return None
    half = [arms(ms[0::2], bar), arms(ms[1::2], bar)]
    m01, r01 = matched(half[0], half[1]); m10, r10 = matched(half[1], half[0])
    pairs = np.array(r01) if r01 else np.zeros((0, 3))
    img = np.asarray(h[0].data)
    lum = img.astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
    disc_lum = at(lum)

    # log-polar frame, cell centres as in the dust database
    th = (np.arange(AZ) + 0.5) / AZ * 2 * np.pi
    rr = RMIN * (RMAX / RMIN) ** ((np.arange(RINGS) + 0.5) / RINGS)
    T, Rg = np.meshgrid(th, rr)
    pc, pr = f.image(Rg * np.cos(T), Rg * np.sin(T))
    pat = lambda a: ndimage.map_coordinates(a.astype(np.float32), [pr, pc], order=1, cval=0)
    cover = (pc >= 0) & (pc <= 524) & (pr >= 0) & (pr <= 524) & (pat(h[2].data) < 5)
    polar = pat(lum)
    nvol = len(ms)
    votes = np.sum(ms, axis=0).astype(np.float32) / nvol
    pvotes = sample(votes, Rg * np.cos(T), Rg * np.sin(T))
    ringmean = (polar * cover).sum(1) / np.maximum(cover.sum(1), 1)

    curves, extra, total = [], [], 0.0
    for a in found:
        q, w = a['q'], a['width']
        rad = np.hypot(q[:, 0], q[:, 1]); ang = np.unwrap(np.arctan2(q[:, 1], q[:, 0]))
        mean = np.interp(rad, rr, ringmean)
        contrast = sample(disc_lum, q[:, 0], q[:, 1]) / np.maximum(mean, 1) - 1
        fwhm = image_fwhm(disc_lum, q, normals(q), w)
        curves.append(dict(kind='arm', parent=None, significance=round(float(np.median(a['support'])), 3),
            nodes=[dict(angle=round(float(ang[i]), 4), radius=round(float(rad[i]), 4),
                        width=round(float(w[i]), 4), contrast=round(float(contrast[i]), 3)) for i in range(len(q))]))
        extra.append(dict(support=np.round(a['support'], 2).tolist(), widthQ1=np.round(a['q1'], 4).tolist(),
            widthQ3=np.round(a['q3'], 4).tolist(),
            imageFwhm=[None if np.isnan(v) else round(float(v), 4) for v in fwhm]))
        total += arclen(q)
    # width at fixed vote thresholds of the drawn aggregate, at every node
    qa = np.concatenate([a['q'] for a in found]); na = np.concatenate([normals(a['q']) for a in found])
    thresholds = {}
    for t in (0.2, 0.35, 0.5):
        lo, hi = extents([votes >= t], qa, na)
        thresholds[str(t)] = [None if np.isnan(v) else round(float(v), 4) for v in (hi - lo)[0]]

    d = folder(root, row['id']); os.makedirs(d, exist_ok=True)
    json.dump(curves, open(f'{d}/curves.json', 'w'), separators=(',', ':'))
    json.dump(dict(curves=extra, widthAtVoteThreshold=thresholds), open(f'{d}/nodes_extra.json', 'w'), separators=(',', ':'))
    Image.fromarray(img).save(f'{d}/cutout.jpg', quality=92)
    Image.fromarray(np.clip(np.stack([at(img[..., k]) for k in range(3)], -1), 0, 255).astype(np.uint8)).save(f'{d}/disc.jpg', quality=92)
    Image.fromarray(np.clip(polar, 0, 255).astype(np.uint8)).save(f'{d}/polar.png', optimize=True)
    Image.fromarray(cover.astype(np.uint8) * 255).save(f'{d}/coverage.png', optimize=True)
    Image.fromarray(np.clip(pvotes * 255, 0, 255).astype(np.uint8)).save(f'{d}/votes_polar.png', optimize=True)
    Image.fromarray(np.clip(h[3].data, 0, 255).astype(np.uint8)).save(f'{d}/mask.png', optimize=True)
    Image.fromarray(np.clip(h[4].data, 0, 255).astype(np.uint8)).save(f'{d}/mask_bar.png', optimize=True)

    all_w = np.concatenate([a['width'] for a in found])
    meta = dict(id=row['id'], split=split_of(row['id']), source=row['file'], ra=row['ra'], dec=row['dec'],
        axisRatio=row['ba'], paDeg=row['pa'], radiusArcsec=round(f.r, 2), arcsecPerPx=round(f.scale, 5),
        centrePx=[round(f.cx, 2), round(f.cy, 2)], z=row['z'], spiralVote=row['spiralVote'],
        volunteers=nvol, arms=len(found), arcLength=round(total, 2),
        support=round(float(np.median(np.concatenate([a['support'] for a in found]))), 3),
        splitHalfMatch=round((m01 + m10) / 2, 3),
        splitHalfOffset=None if not len(pairs) else round(float(np.median(pairs[:, 2])), 4),
        splitHalfWidthError=None if not len(pairs) else round(float(np.median(np.abs(np.log(pairs[:, 1] / pairs[:, 0])))), 3),
        splitHalfWidths=[[round(float(a), 4), round(float(b), 4)] for a, b, _ in pairs[::4]],
        medianWidth=round(float(np.median(all_w)), 4))
    json.dump(meta, open(f'{d}/meta.json', 'w'))
    return meta['id']

def grade(m):
    """Thresholds set by eye on the training split."""
    w = m['splitHalfWidthError']
    if m['volunteers'] >= 8 and m['arcLength'] >= 1.5 and m['splitHalfMatch'] >= 0.7 and m['support'] >= 0.45:
        return 'clear'
    if m['volunteers'] >= 5 and m['arcLength'] >= 0.8 and m['splitHalfMatch'] >= 0.45 and m['support'] >= 0.3:
        return 'usable'
    return 'dropped'

def write_index(work, root):
    arm = []
    for p in glob(f'{root}/arms/*/*/meta.json') + glob(f'{root}/heldout/arms/*/meta.json'):
        m = json.load(open(p))
        m.pop('splitHalfWidths', None)
        m['grade'] = grade(m)
        m['dir'] = os.path.relpath(os.path.dirname(p), root)
        arm.append(m)
    arm.sort(key=lambda m: m['id'])

    rows = json.load(open(f'{work}/types.json'))
    types = []
    for r in rows:
        src = f"{work}/types/{r['id']}.jpg"
        if not os.path.exists(src): continue
        s = split_of(r['id'])
        d = 'heldout/types' if s == 'heldout' else f'types/{s}'
        os.makedirs(f'{root}/{d}', exist_ok=True)
        dst = f"{root}/{d}/{r['id']}.jpg"
        if not os.path.exists(dst): shutil.copy(src, dst)
        types.append(dict(r, split=s, file=f"{d}/{r['id']}.jpg",
            imageSource='sdss-dr18' if os.path.exists(f"{work}/types/{r['id']}.sdss") else 'legacy-dr9',
            arcsecPerPx=round(max(1.6 * r['d25Arcsec'] / 384, 0.12), 4), sizePx=384))

    def dump(path, obj):
        with open(path + '.part', 'w') as f: json.dump(obj, f, separators=(',', ':'))
        os.replace(path + '.part', path)

    os.makedirs(f'{root}/heldout', exist_ok=True)
    for name, items in (('arms', arm), ('types', types)):
        os.makedirs(f'{root}/{name}', exist_ok=True)
        dump(f'{root}/{name}/index.json', [i for i in items if i['split'] != 'heldout'])
        dump(f'{root}/heldout/{name}.index.json', [i for i in items if i['split'] == 'heldout'])
    dump(f'{root}/index.json', dict(arms='arms/index.json', types='types/index.json', heldout='heldout/ (scorer only)'))
    print('arms', Counter((m['split'], m['grade']) for m in arm))
    print('arms by grade', Counter(m['grade'] for m in arm))
    print('types', Counter((t['type'], t['split']) for t in types))
    print('types', len(types), Counter(t['type'] for t in types), 'edge-on', sum(t['edgeOn'] for t in types),
          Counter(t['imageSource'] for t in types))


def main():
    seed_path, raw = sys.argv[1:]
    root = os.path.join(raw, "truth")
    with open(seed_path) as handle:
        seed = json.load(handle)
    keys = ["file", "ra", "dec", "ba", "pa", "th50", "z", "spiralVote"]
    rows = [dict(zip(keys, row), id=row[0].split("_")[1]) for row in seed["arms"]]
    rows = [row for row in rows if os.path.exists(f"{raw}/gz3d/{row['file']}")]
    with Pool(3) as pool:
        done = [r for r in pool.imap_unordered(one, [(row, raw, root) for row in rows], chunksize=2) if r]
    print(len(rows), "files,", len(done), "with arms")
    write_index(raw, root)


if __name__ == "__main__":
    main()
