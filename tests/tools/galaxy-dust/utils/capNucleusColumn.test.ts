import { describe, expect, it } from 'vitest';

import { capNucleusColumn } from '../../../../tools/galaxy-dust/utils/capNucleusColumn';

const COLUMNS = 8;
const RINGS = 64;
const R_MIN = 0.02;

describe('capNucleusColumn', () => {
  it('holds a bright nucleus down without flattening the lanes in it', () => {
    const radius = (ring: number) => R_MIN ** (1 - (ring + 0.5) / RINGS);
    // Inside r 0.1 the column stands far over the ceiling; every second cell is a lane.
    const column = Float32Array.from({ length: RINGS * COLUMNS }, (_, cell) => {
      const bright = radius(Math.floor(cell / COLUMNS)) < 0.1 ? 40 : 1;
      return bright * (cell % 2 === 0 ? 1.5 : 0.5);
    });
    const held = capNucleusColumn(column, COLUMNS, R_MIN);
    const innermost = held.slice(0, COLUMNS);
    expect(innermost[0]! / innermost[1]!).toBeCloseTo(3);
    const ringMean = innermost.reduce((sum, value) => sum + value) / COLUMNS;
    expect(ringMean).toBeLessThan(10);
    const outermost = (RINGS - 1) * COLUMNS;
    expect(held[outermost]).toBe(column[outermost]);
  });
});
