import { describe, expect, it } from 'vitest';

import { fillCoverageHoles } from '../../../../../tools/galaxy-renderer/src/matcher/structureTrace/fillCoverageHoles';

const SIZE = 101;

describe('fillCoverageHoles', () => {
  it('closes pinholes with the level around them and leaves a missing side missing', () => {
    // Every third pixel unseen on the left half, nothing seen on the right.
    const coverage = Uint8Array.from({ length: SIZE * SIZE }, (_, i) =>
      i % SIZE < 50 && i % 3 !== 0 ? 1 : 0,
    );
    const column = Float32Array.from(coverage, (seen) => (seen ? 2 : 0));
    const out = fillCoverageHoles(
      { width: SIZE, height: SIZE, column, centerX: 50, centerY: 50, radius: 100 },
      coverage,
    );
    const row = 50 * SIZE;
    for (let x = 5; x < 45; x++) {
      expect(out.coverage[row + x]).toBe(1);
      expect(out.image.column[row + x]).toBeCloseTo(2);
    }
    expect(out.coverage[row + 60]).toBe(0);
  });
});
