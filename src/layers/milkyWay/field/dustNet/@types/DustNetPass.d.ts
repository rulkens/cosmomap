import type { DUST_NET_PASS_COST } from '../data/dustNet.constants';

/** One dispatch of the refiner: a band of rings of one pass of one ×2 level. */
export type DustNetPass = {
  readonly entry: keyof typeof DUST_NET_PASS_COST;
  readonly level: number; // 0 = the guide
  readonly layer: number; // 0..5 for the convolutions, else 0
  readonly firstRow: number;
  readonly rows: number;
};
