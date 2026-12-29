import type { GalaxyDiscWarp } from './GalaxyDiscWarp';

/** The disc's starlight; its H-alpha is `light x lineShare` on top. */
export type GalaxyDisc = {
  readonly light: number;
  readonly youngShare: number; // of `light`
  readonly lineShare: number; // of `light`
  readonly gr: number;
  readonly height: number; // Gaussian sigma
  readonly warp: GalaxyDiscWarp;
  /** Old light on an arm over that between arms, where measured; absent is the painter's own. */
  readonly armOld?: number;
};
