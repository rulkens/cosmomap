import { DUST_NET_PASS_COST, DUST_NET_SUBMIT_COST } from '../data/dustNet.constants';
import type { DustNetPass } from '../@types/DustNetPass';

const STEPS: readonly (readonly [DustNetPass['entry'], number])[] = [
  ['logColumn', 0],
  ['contrast', 0],
  ['inputs', 0],
  ['convIn', 0],
  ['convHidden', 1],
  ['convHidden', 2],
  ['convHidden', 3],
  ['convHidden', 4],
  ['convOut', 5],
  ['refine', 0],
];

/**
 * Every dispatch of `levels` ×2 steps from an `az` × `rings` guide, in order, grouped into
 * submits of about equal cost so one can go out per frame. A pass too big for a submit is cut
 * into bands of whole workgroups.
 */
export function planDustNetPasses(az: number, rings: number, levels: number): DustNetPass[][] {
  const submits: DustNetPass[][] = [[]];
  let spent = 0;
  for (let level = 0; level < levels; level++) {
    const width = az << level;
    const height = rings << level;
    for (const [entry, layer] of STEPS) {
      const perRow = DUST_NET_PASS_COST[entry] * width;
      const band = Math.max(8, Math.floor(DUST_NET_SUBMIT_COST / perRow / 8) * 8);
      for (let firstRow = 0; firstRow < height; firstRow += band) {
        const rows = Math.min(band, height - firstRow);
        if (spent + rows * perRow > DUST_NET_SUBMIT_COST && spent > 0) {
          submits.push([]);
          spent = 0;
        }
        submits[submits.length - 1]!.push({ entry, level, layer, firstRow, rows });
        spent += rows * perRow;
      }
    }
  }
  return submits;
}
