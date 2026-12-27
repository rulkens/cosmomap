import { describe, expect, it } from 'vitest';

import { completeDustGuide } from '../../../../tools/galaxy-dust/utils/completeDustGuide';
import { buildDustLibrary } from '../../../../tools/galaxy-dust/utils/buildDustLibrary';
import { splitDustGuide } from '../../../../tools/galaxy-dust/utils/splitDustGuide';

const AZ = 48;
const RINGS = 24;
const structure = { curves: [], rMin: 0, rMax: 1, laneSlope: 0 };
const measured = () => ({
  az: AZ,
  rings: RINGS,
  column: Float32Array.from({ length: AZ * RINGS }, (_, i) => 1 + Math.sin(i * 1.7) * 0.5),
  coverage: Float32Array.from({ length: AZ * RINGS }, (_, i) => (i % AZ < 30 ? 1 : 0)),
});

describe('completeDustGuide', () => {
  it('keeps every measured cell and fills every other one with finite dust', () => {
    const guide = measured();
    const out = completeDustGuide({ guide, structure }, buildDustLibrary([], AZ, RINGS), 0.02, 3);
    for (let i = 0; i < AZ * RINGS; i++) {
      if (guide.coverage[i]) expect(out.column[i]).toBe(guide.column[i]);
      else expect(out.column[i]).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(out.column[i])).toBe(true);
    }
    expect(out.coverage.every((share) => share === 1)).toBe(true);
  });
});
