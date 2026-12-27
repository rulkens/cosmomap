import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// numpy and scipy only come with uv: without it (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy --with astropy --with pillow python -B -c'
      .split(' ')
      .concat(code),
    {
      cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust/photoRebuild'),
      encoding: 'utf8',
    },
  );
const ready = python('import numpy, scipy, astropy, PIL').status === 0;

// A round galaxy, red at its nucleus (g-r 1.1) and bluer outside (0.5), with one blue star on it.
const SCENE = `
import numpy as np
from measureSpheroid import total_gr
y, x = np.mgrid[:401, :401] - 200.0
radius = np.hypot(x, y)
light = np.exp(-radius / 40)
green = light * 10 ** (-0.4 * np.where(radius < 20, 1.1, 0.5))
inside = radius < 160
whole = -2.5 * np.log10(green[inside].sum() / light[inside].sum())
light[200:205, 260:265] += 30
green[200:205, 260:265] += 60
print(whole, total_gr(green, light, 1.0, 1.0, 0.0, 160.0))
`;

describe.skipIf(!ready)('the colour of a galaxy without a disc', () => {
  it('is that of all its light within the radius, not of its nucleus or a star on it', () => {
    const run = python(SCENE);
    expect(run.stderr).toBe('');
    const [whole, measured] = run.stdout.trim().split(' ').map(Number);
    expect(measured).toBeCloseTo(whole!, 1);
  });
});
