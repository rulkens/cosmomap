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

// A 9th magnitude star whose wings reach 40 arcsec, on the outer disc of a 1 arcsec/pixel cutout.
const SCENE = `
import os, sys, tempfile, numpy as np
from astropy.io import fits
from astropy.wcs import WCS
sys.path.insert(0, 'donors')
from prepareGalaxyDonor import star_pixels
wcs = WCS(naxis=2)
wcs.wcs.ctype, wcs.wcs.crval = ['RA---TAN', 'DEC--TAN'], [150, 0]
wcs.wcs.crpix, wcs.wcs.cdelt = [200.5, 200.5], [-1 / 3600, 1 / 3600]
y, x = np.mgrid[:400, :400]
d = np.hypot(x - 320, y - 200)
band = np.random.default_rng(1).normal(0, 0.1, x.shape) + 4000 * np.exp(-d / 4) + 20 * np.clip(1 - d / 40, 0, 1)
folder = tempfile.mkdtemp()
gr = os.path.join(folder, 'gr.fits')
fits.writeto(gr, np.array([band, band], np.float32), wcs.to_header())
ra, dec = wcs.pixel_to_world_values(320, 200)
with open(os.path.join(folder, 'gaia.tsv'), 'w') as handle:
    handle.write(f'{ra}\\t{dec}\\t9\\t10\\t0.1\\t20\\t0.1\\t20\\t0.1\\n')
entry = dict(raDeg=150, decDeg=0, positionAngleDeg=90, inclinationDeg=0, discRadiusPx=190, pixelScaleArcsec=1,
             files=[dict(name='gaia.tsv', role='stars')])
mask, _ = star_pixels(entry, gr)
print(mask[200, 285], mask[200, 250])
`;

describe.skipIf(!ready)('a bright foreground star', () => {
  it('is masked out to the end of its wings, and no further', () => {
    const run = python(SCENE);
    expect(run.stderr).toBe('');
    expect(run.stdout.trim()).toBe('True False');
  }, 60_000);
});
