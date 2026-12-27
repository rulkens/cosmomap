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

// Magnitudes rising steeply from the nucleus, and a lane on one side of it 500 pc out.
const SCENE = `
import json, numpy as np
import buildSurveyGalaxy as build
x, y = build.dust.grid()
work_pc = 4000 / build.dust.WORK
r = np.hypot(x, y) * 4000
lane = (np.abs(r - 500) < 60) & (y > 0)
value = (r / 400 + 0.3 * lane).astype(np.float32)
print(json.dumps(float(np.median((value - build.around(value, work_pc))[lane]))))
`;

describe.skipIf(!ready)('what a lane stands out from', () => {
  it('finds a lane beside a nucleus, where the light falls faster than the lane dims it', () => {
    const run = python(SCENE);
    expect(run.stderr).toBe('');
    expect(JSON.parse(run.stdout)).toBeGreaterThan(0.2);
  });
});
