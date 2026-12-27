import { describe, expect, it } from 'vitest';

import { decodeDustGuide } from '../../../../tools/galaxy-dust/utils/decodeDustGuide';
import { encodeDustGuide } from '../../../../tools/galaxy-dust/utils/encodeDustGuide';

describe('dust guide bytes', () => {
  it('keeps unmeasured cells apart from measured black ones', () => {
    const column = Float32Array.from([4, 0, 1, 2]);
    const coverage = Float32Array.from([1, 1, 0, 1]);
    const { bytes, max } = encodeDustGuide({ az: 4, rings: 1, column, coverage });
    const out = decodeDustGuide(bytes, { az: 4, rings: 1, rMin: 0.02, rMax: 1, max });
    expect([...out.coverage]).toEqual([1, 1, 0, 1]);
    out.column.forEach((value, i) => {
      if (coverage[i]) expect(Math.abs(value - column[i]!)).toBeLessThan(0.02 * max);
    });
  });
});
