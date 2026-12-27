import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// numpy and scipy come only with uv: without it (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy --with astropy --with pillow python -B -c'
      .split(' ')
      .concat(code),
    {
      cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust/fullExtent'),
      encoding: 'utf8',
    },
  );
const ready = python('import numpy, scipy, astropy, PIL').status === 0;

/** An exponential disc, a real gap between arms, and a box a survey took too much sky from. */
const DISC = `
import numpy as np
from buildSharpLight import on_falloff, sky_lost

at = (np.arange(256) + 0.5) * 2 / 256 - 1
x, y = np.meshgrid(at, at)
radius = np.hypot(x, y)
noise = np.random.default_rng(1).normal(0, 2e-4, x.shape)
whole = (np.maximum(np.exp(-4 * radius) - np.exp(-4), 0) + noise).astype(np.float32)
gap = (x < -0.6) & (np.abs(y) < 0.2)
whole[gap] = 0.2 * whole[gap]
box = (x > 0.55) & (np.abs(y) < 0.3)
cut = np.where(box, -0.01, whole).astype(np.float32)
lost = sky_lost(cut, radius)
taken = np.maximum(cut, 0)
out = on_falloff(taken, radius, lost)
deep = box & (radius > 0.8) & (radius < 0.95)
print((out / whole)[deep].min() > 0.25, np.array_equal(out[x < 0], taken[x < 0]),
      not sky_lost(whole, radius).any())
`;

describe.skipIf(!ready)('light the sky fit took from a disc', () => {
  it('takes the level around it, and nothing else moves', () => {
    const run = python(DISC);
    expect(run.stderr).not.toContain('Error');
    expect(run.stdout.trim()).toBe('True True True');
  }, 60_000);
});
