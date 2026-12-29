import { describe, expect, it } from 'vitest';
import { polarOfSquare } from '../../../../../../src/layers/milkyWay/field/dustNet/utils/polarOfSquare';

const side = 9;
// One lane, a cell wide, along the diagonal.
const square = Float32Array.from({ length: side * side }, (_, i) =>
  i % side === Math.floor(i / side) ? 4 : 0,
);

describe('polarOfSquare', () => {
  it('reads a cell centre at the cell’s own value, so no lane is softened', () => {
    // Four columns at one diagonal cell from the middle: each lands on a cell centre.
    const [onLane, offLane] = polarOfSquare(square, 4, 1, 2 * (2 / side) ** 2);
    expect(onLane).toBeCloseTo(4, 4);
    expect(offLane).toBeCloseTo(0, 4);
  });

  it('never goes negative beside a sharp lane', () => {
    expect(Math.min(...polarOfSquare(square, 64, 32, 0.02))).toBeGreaterThanOrEqual(0);
  });
});
