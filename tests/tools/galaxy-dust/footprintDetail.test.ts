import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The dust builder needs numpy and scipy, which only uv brings: without it (CI) nothing runs.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy --with scipy --with astropy --with pillow python -B -c'
      .split(' ')
      .concat(code),
    { cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust'), encoding: 'utf8' },
  );
const ready = python('import numpy, scipy, astropy').status === 0;

// A level wide map over a footprint JWST sees half empty: an arm on the left, one faint speck in
// the empty half.
const SCENE = `
import json, numpy as np, sys
sys.path.insert(0, 'fullExtent')
import buildSharpDust as sharp
jwst = np.full((200, 200), 0.02)
jwst[:, :80] = 2.0
jwst[100:104, 150:154] = 0.22
level = np.ones_like(jwst)
closed = np.ones(jwst.shape, bool)
detail = sharp.footprint_detail(jwst, closed, level, np.ones_like(jwst))
per_jwst = level.sum() / sharp.level_of(jwst, closed, sharp.LEVEL).sum()
step = float(detail[101, 151] - detail[101, 170])
same = sharp.footprint_detail(jwst, closed, sharp.level_of(jwst, closed, sharp.LEVEL), np.ones_like(jwst))
mine = sharp.level_of(jwst, closed, sharp.LEVEL)
floor = 0.05 * mine.mean()
print(json.dumps([step, 0.2 * per_jwst, float(np.abs(same - (jwst + floor) / (mine + floor)).max())]))
`;

describe.skipIf(!ready)('the dust detail inside JWST’s footprint', { timeout: 60_000 }, () => {
  it('keeps a faint speck as faint as JWST shows it where the wide map holds more', () => {
    const run = python(SCENE);
    expect(run.stderr).toBe('');
    const [step, shown, matching] = JSON.parse(run.stdout) as [number, number, number];
    // Before: the wide map's whole level was shared out by JWST's ratio, and the speck took it.
    expect(step).toBeCloseTo(shown, 1);
    expect(step).toBeLessThan(0.3);
    // Where the two maps agree, the detail is JWST's ratio to its own surroundings.
    expect(matching).toBeLessThan(1e-6);
  });
});
