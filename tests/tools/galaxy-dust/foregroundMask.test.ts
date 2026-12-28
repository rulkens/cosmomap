import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The masks need numpy and scipy, which only uv brings: without it (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy --with astropy --with pillow python -B -c'
      .split(' ')
      .concat(code),
    { cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust'), encoding: 'utf8' },
  );
const ready = python('import numpy, scipy, astropy').status === 0;

// A disc of radius 137 px in a 316 px cutout, with a red knot at 0.29 of the radius and one at 0.9.
const SCENE = `
import json, numpy as np
from astropy.wcs import WCS
import extractGalaxyLight as light
import sys
sys.path.insert(0, 'fullExtent')
import buildSharpLight as sharp
wcs = WCS(naxis=2)
wcs.wcs.ctype, wcs.wcs.crval = ['RA---TAN', 'DEC--TAN'], [150, 0]
wcs.wcs.crpix, wcs.wcs.cdelt = [158.5, 158.5], [-1 / 3600, 1 / 3600]
y, x = np.mgrid[:316, :316]
r = 100 * np.exp(-np.hypot(x - 157.5, y - 157.5) / 40) + np.random.default_rng(1).normal(0, 0.1, x.shape)
g = 0.8 * r
for cx in (197, 281):
    knot = np.hypot(x - cx, y - 157) < 6
    r = r + 60 * knot
entry = dict(raDeg=150, decDeg=0, positionAngleDeg=90, inclinationDeg=0, discRadiusPx=137, pixelScaleArcsec=1)
cube = np.array([g, r], np.float32)
at = lambda e: [bool(light.foreground(cube, wcs, e)[157, cx]) for cx in (197, 281)]
read = [bool(sharp.starless_mask(cube, wcs, entry)[157, cx]) for cx in (197, 281)]
print(json.dumps([at(entry), at(dict(entry, starless=True)), read]))
`;

// `uv` builds its environment on a first run.
describe.skipIf(!ready)('the light guide’s foreground mask', { timeout: 60_000 }, () => {
  it('keeps the inner disc of a picture whose stars are already out', () => {
    const run = python(SCENE);
    expect(run.stderr).toBe('');
    const [raw, starless, read] = JSON.parse(run.stdout) as boolean[][];
    expect(raw).toEqual([true, true]);
    expect(starless).toEqual([false, true]);
    // The sharp light reads `starless.fits`, whatever its seed row says.
    expect(read).toEqual([false, true]);
  });
});
