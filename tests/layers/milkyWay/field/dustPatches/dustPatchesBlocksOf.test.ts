import { describe, expect, it } from 'vitest';
import { dustPatchesBlocksOf } from '../../../../../src/layers/milkyWay/field/dustPatches/utils/dustPatchesBlocksOf';

const request = { side: 128, seed: 7 };
const blocksOf = (words: Uint32Array) =>
  Array.from({ length: words.length / 8 }, (_, i) => words.subarray(8 * i, 8 * i + 8));

describe('dustPatchesBlocksOf', () => {
  it('never puts two overlapping blocks in one wave', () => {
    const { data, waves } = dustPatchesBlocksOf(request);
    const blocks = blocksOf(data);
    for (const { first, count } of waves) {
      const wave = blocks.slice(first, first + count);
      for (const a of wave) {
        for (const b of wave) {
          if (a === b) continue;
          expect(Math.abs(a[0]! - b[0]!) >= 40 || Math.abs(a[1]! - b[1]!) >= 40).toBe(true);
        }
      }
    }
  });
});
