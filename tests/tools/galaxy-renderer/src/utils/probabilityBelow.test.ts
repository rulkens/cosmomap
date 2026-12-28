import { describe, expect, it } from 'vitest';

import { SHAPE_PROBABILITIES } from '../../../../../tools/galaxy-renderer/src/data/shapeProbabilities.constants';
import { probabilityBelow } from '../../../../../tools/galaxy-renderer/src/utils/probabilityBelow';
import { quantileValue } from '../../../../../tools/galaxy-renderer/src/utils/quantileValue';

describe('probabilityBelow', () => {
  const q = SHAPE_PROBABILITIES.map((p) => p * p);

  it('inverts quantileValue and saturates past the ends', () => {
    for (const u of [0.003, 0.33, 0.5, 0.91, 0.999]) {
      expect(probabilityBelow(q, quantileValue(q, u))).toBeCloseTo(u);
    }
    expect(probabilityBelow(q, -1)).toBe(0);
    expect(probabilityBelow(q, 2)).toBe(1);
  });
});
