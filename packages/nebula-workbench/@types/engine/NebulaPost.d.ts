import type { ToneMapCurve } from '@cosmomap/shared/src/@types/data/ToneMapCurve';

/** The post chain's knobs; none is saved with a nebula. */
export type NebulaPost = {
  readonly exposure: number;
  readonly curve: ToneMapCurve;
  readonly bloom: number;
};
