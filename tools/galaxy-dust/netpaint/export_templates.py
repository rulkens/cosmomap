"""templates.json: what a galaxy with no photo borrows from fitted ones (CONTRACT.md).
usage: export_templates.py [out folder]   (default: the app's public/lut/drawnArms)"""
import json, pathlib, sys
import numpy as np
from arm_fits import arm_fits, wander

APP = pathlib.Path(__file__).resolve().parents[3] / 'public/lut/drawnArms'
# What the app's painter reads of an arm, and of those what it lets wander.
LENT, WANDERING = ('ad', 'off', 'dw'), ('off', 'dw')


def plain(t):
    return np.round(t.numpy().astype(np.float64), 6).tolist()


def templates(out):
    fits = arm_fits()
    entries = {}
    for name, fit in fits.items():
        entries[name] = dict(kpc=round(fit['radiusKpc'], 3), **{k: plain(fit[k]) for k in ('py', 'po', 'pd', 'pc', 'kc', 'lop', 'end')},
                             arms=[{k: round(float(a[k].mean()), 5) for k in LENT} for a in fit['arms'] if a['main']])
    spread = {k: dict(spread=round(s, 5), memory=round(m, 5)) for k, (s, m) in wander(fits.values()).items() if k in WANDERING}
    (out / 'templates.json').write_text(json.dumps(dict(wander=spread, galaxies=entries), separators=(',', ':')) + '\n')


if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else APP
    out.mkdir(parents=True, exist_ok=True)
    templates(out)
