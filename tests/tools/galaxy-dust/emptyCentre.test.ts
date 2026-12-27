import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The split needs numpy and scipy, which only uv brings: without it (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy python -B -c'.split(' ').concat(code),
    { cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust'), encoding: 'utf8' },
  );
const ready = python('import numpy, scipy').status === 0;

/** An irregular with no light where its nucleus should be: IC 1613. */
const HOLLOW = `
import numpy as np
from splitGalaxyCentre import bulge_of

x, y = np.meshgrid(np.linspace(-1, 1, 201), np.linspace(-1, 1, 201))
radius = np.hypot(x, y)
light = np.where((radius > 0.5) & (radius < 0.8), 1.0, 0.0)
fit, flattening, _ = bulge_of(x, y, light, radius < 1, 0.6, 0.005, 0.3)
print(np.isfinite(flattening))
`;

describe.skipIf(!ready)('a centre with no light', () => {
  it('has a bulge fit rather than a crash', () => {
    const run = python(HOLLOW);
    expect(run.stderr).not.toContain('Error');
    expect(run.stdout.trim()).toBe('True');
  }, 60_000);
});
