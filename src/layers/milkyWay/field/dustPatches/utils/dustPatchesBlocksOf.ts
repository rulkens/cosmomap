import { mulberry32 } from '../../../../../../packages/shared/src/utils/random/mulberry32';
import type { DustPatchesBlocks } from '../@types/DustPatchesBlocks';
import type { DustPatchesRequest } from '../@types/DustPatchesRequest';
import { DUST_PATCHES_BLOCK, DUST_PATCHES_OVERLAP } from '../data/dustPatches.constants';

const STEP = DUST_PATCHES_BLOCK - DUST_PATCHES_OVERLAP;

const mix = (hash: number, value: number) => Math.imul(hash ^ value, 0x01000193) >>> 0;

/**
 * The blocks over the disc, each seeded by its place. Wave = column + 2 row: every block it overlaps
 * from above or the left is in an earlier wave.
 */
export function dustPatchesBlocksOf({ side, seed }: DustPatchesRequest): DustPatchesBlocks {
  const draw = mulberry32(seed);
  const first = [0, 1].map(() => STEP - Math.floor(draw() * STEP));
  const [topFirst, leftFirst] = first as [number, number];
  const end = side + DUST_PATCHES_BLOCK;
  const found: { wave: number; words: number[] }[] = [];
  for (let row = 0, top = topFirst; top < end; row++, top += STEP) {
    for (let column = 0, left = leftFirst; left < end; column++, left += STEP) {
      // the disc's cell nearest its centre under the block, axis by axis
      const [u, v] = [left, top].map((from) => {
        const least = Math.max(from - DUST_PATCHES_BLOCK, 0);
        const most = Math.min(from, side) - 1;
        return least > most
          ? Infinity
          : (Math.min(most, Math.max(least, side / 2)) * 2 + 1) / side - 1;
      }) as [number, number];
      const onDisc = Math.hypot(u, v) < 1.02;
      if (!onDisc) continue;
      const own = mix(mix(mix(0x811c9dc5, seed), row), column);
      // the fourth word pads; the last four are the pick, written by the search
      found.push({ wave: column + 2 * row, words: [top, left, own, 0, 0, 0, 0, 0] });
    }
  }
  found.sort((a, b) => a.wave - b.wave);
  const waves: DustPatchesBlocks['waves'] = [];
  found.forEach((block, i) => {
    if (i === 0 || block.wave !== found[i - 1]!.wave) waves.push({ first: i, count: 0 });
    waves[waves.length - 1]!.count++;
  });
  return { data: Uint32Array.from(found.flatMap((block) => block.words)), waves };
}
