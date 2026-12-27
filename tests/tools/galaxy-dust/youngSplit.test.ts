import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { YOUNG_GR } from '../../../src/layers/milkyWay/field/lightGuide/data/unmeasuredColour.constants';

// numpy and scipy come only with uv: without it (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy --with astropy --with pillow python -B -c'
      .split(' ')
      .concat(code),
    { cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust'), encoding: 'utf8' },
  );
const ready = python('import numpy, scipy, astropy, PIL').status === 0;

// An old disc with a young ring giving half its pixels' light, and no dust: each caller has to
// find the half again.
const SCENE = `
import contextlib, io, json, os, sys, tempfile, numpy as np
from astropy.io import fits
from astropy.wcs import WCS
sys.path.insert(0, 'fullExtent')
import buildSharpLight, extractGalaxyLight, extractGalaxyYoung

ratio = lambda gr: 10 ** (-0.4 * gr)
split = lambda light, gr: (light * 2 * ratio(gr) / (1 + ratio(gr)), light * 2 / (1 + ratio(gr)))
size, disc = 512, 180
wcs = WCS(naxis=2)
wcs.wcs.ctype, wcs.wcs.crval = ['RA---TAN', 'DEC--TAN'], [150, 0]
wcs.wcs.crpix, wcs.wcs.cdelt = [256.5, 256.5], [-1 / 3600, 1 / 3600]
row, column = np.mgrid[:size, :size]
radius = np.hypot(column - 255.5, row - 255.5) / disc
fade = np.clip((1.2 - radius) / 0.3, 0, 1)
old = 100 * np.exp(-2 * radius) * fade ** 2 * (3 - 2 * fade)
patch = np.exp(-((radius - 0.55) / 0.14) ** 4)
young = old * patch
g, r = (a + b + np.random.default_rng(i).normal(0, 0.5, a.shape)
        for i, (a, b) in enumerate(zip(split(old, 0.65), split(young, YOUNG))))

root = tempfile.mkdtemp()
folder = os.path.join(root, 'x')
derived = os.path.join(folder, 'derived')
os.makedirs(derived)
os.makedirs(os.path.join(folder, 'measured'))
os.makedirs(os.path.join(root, 'presets'))
cube = np.array([g, r], np.float32)
for name in ('gr.fits', 'derived/starless.fits'):
    fits.writeto(os.path.join(folder, name), cube, wcs.to_header())
entry = dict(id='x', galaxy='X', type='Sc', raDeg=150, decDeg=0, positionAngleDeg=90, inclinationDeg=0,
             distanceMpc=10, discRadiusPx=disc, pixelScaleArcsec=1, maskDisc=[], files=[])
for name, value in (('seed.json', [entry]), ('x/seed.json', [entry]), ('x/measured/shape.json', {}),
                    ('x/derived/column.json', dict(rings=64, az=192, rMin=0.02)),
                    ('presets/x.json', dict(p=dict(shared={}), f=dict(lightGuide=dict(
                        rings=2, az=2, rMin=0.02, young=[128] * 4, old=[128] * 4, youngMax=1, oldMax=1,
                        colour=[128] * 4))))):
    with open(os.path.join(root, name), 'w') as handle:
        json.dump(value, handle)
column_map = np.zeros((64, 192), np.float32)
column_map[-1, 100] = 1
column_map.tofile(os.path.join(derived, 'column.f32'))
# Its presence says the light is the photo's own, amounts and all.
np.ones((2, 64, 128), np.float32).tofile(os.path.join(derived, 'transmission.f32'))
np.ones((64, 192), np.uint8).tofile(os.path.join(derived, 'coverage.u8'))

def at_patch(values, rings, turns, r_min):
    ring = int(rings * (1 - np.log(0.55) / np.log(r_min)))
    return float(values.reshape(rings, turns)[ring, 0])

def guide_share(guide):
    a, b = (np.array(guide[k]) / 255 for k in ('young', 'old'))
    a, b = (at_patch(v ** 2, guide['rings'], guide['az'], guide['rMin']) for v in (a, b))
    a, b = a * guide['youngMax'], b * guide['oldMax']
    return a / (a + b)

with contextlib.redirect_stdout(io.StringIO()):
    built = buildSharpLight.build(root, root, root, os.devnull, 'x')['f']['lightGuide']
    extractGalaxyLight.main(os.path.join(root, 'seed.json'), root, 'x', os.path.join(folder, 'gr.fits'))
    total, cells, *_ = extractGalaxyYoung.light_of(
        entry, folder, os.path.join(folder, 'gr.fits'), lambda x, y: (np.zeros(x.shape), np.ones(x.shape, bool)), 0)
with open(os.path.join(derived, 'light.json')) as handle:
    extracted = json.load(handle)
n = cells.shape[0]
middle = int((0.55 + 1) * n / 2)
print(json.dumps([guide_share(built), guide_share(extracted), float(cells[n // 2, middle] / total[n // 2, middle])]))
`;

describe.skipIf(!ready)('young light split from old by colour', () => {
  it('comes back from a known mixture in all three extractors', () => {
    const run = python(SCENE.replace('YOUNG)', `${YOUNG_GR})`));
    expect(run.stderr).not.toContain('Error');
    for (const share of JSON.parse(run.stdout.trim().split('\n').at(-1)!))
      expect(share).toBeCloseTo(0.5, 1);
  }, 180_000);
});

describe.skipIf(!ready)('the young colour of the split', () => {
  it('is the one the renderer draws young light in', () => {
    const run = python('import splitYoung; print(splitYoung.YOUNG_GR)');
    expect(Number(run.stdout)).toBe(YOUNG_GR);
  }, 60_000);
});
