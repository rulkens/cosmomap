/** Risk: Randomize draws the type list evenly, and its eight E classes crowd out the spirals. */
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import { randomInvention } from '../../../../tools/galaxy-renderer/src/data/randomInvention';

describe('randomInvention', () => {
  it('draws families as they are among bright galaxies, never the type just shown', () => {
    const rng = mulberry32(5);
    const types: string[] = ['Sb'];
    for (let i = 0; i < 3000; i++) {
      types.push(randomInvention(rng, types.at(-1)!).hubbleType);
    }
    const share = (family: RegExp) => types.filter((type) => family.test(type)).length / 3001;
    expect(share(/^E/)).toBeLessThan(0.15);
    expect(share(/^S[abc]|^SB/)).toBeGreaterThan(0.6);
    expect(types.some((type, i) => type === types[i - 1])).toBe(false);
  });
});
