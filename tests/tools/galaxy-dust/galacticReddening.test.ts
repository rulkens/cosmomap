import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Without uv (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync('uv', 'run --offline -q --no-project python -B -c'.split(' ').concat(code), {
    cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust/photoRebuild'),
    encoding: 'utf8',
  });
const ready = python('pass').status === 0;

describe.skipIf(!ready)("our own galaxy's reddening of a survey cutout", () => {
  it('brightens g against r by the dust in front of the galaxy', () => {
    const run = python(
      "from galacticReddening import green_gain; print(green_gain('c77', 'sdss'), green_gain('m106', 'sdss'))",
    );
    expect(run.stderr).toBe('');
    const [behindDust, clear] = run.stdout.trim().split(' ').map(Number);
    // NGC 5128: E(B-V) = 0.115 (Schlafly & Finkbeiner 2011, IRSA), so E(g-r) = 0.117 in SDSS.
    expect(2.5 * Math.log10(behindDust!)).toBeCloseTo(0.117, 2);
    expect(2.5 * Math.log10(clear!)).toBeCloseTo(0.017, 2);
  });
});
