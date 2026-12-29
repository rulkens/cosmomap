/** Risk: banding that skips or repeats rings would leave stripes in the map only on big passes. */
import { describe, expect, it } from 'vitest';

import { planDustNetPasses } from '../../../../../../src/layers/milkyWay/field/dustNet/utils/planDustNetPasses';

describe('planDustNetPasses', () => {
  it('covers every ring of every pass once, in workgroup-aligned bands', () => {
    const passes = planDustNetPasses(192, 64, 3).flat();
    const seen = new Map<string, number>();
    for (const { entry, level, layer, firstRow, rows } of passes) {
      const key = `${level}:${entry}:${layer}`;
      expect(firstRow).toBe(seen.get(key) ?? 0);
      expect(firstRow % 8).toBe(0);
      seen.set(key, firstRow + rows);
    }
    expect(seen.size).toBe(30);
    for (const [key, rows] of seen) expect(rows).toBe(64 << Number(key[0]));
  });
});
