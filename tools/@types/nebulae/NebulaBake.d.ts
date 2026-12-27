import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

/** `bake.json`, what `npm run bake-nebula` writes beside its `.npy` volumes. */
export type NebulaBake = {
  /** Level 0's grid, whatever was baked: [864, 1440, 1728] for the Pillars. */
  readonly gridDims: Vec3;
  readonly voxelPc: number;
  /** z of the grid's low corner, pc towards the Sun from the cluster plane. */
  readonly zLowPc: number;
  readonly emission: { readonly peaks: Vec3; readonly top: number };
  readonly extinction: { readonly peak: number; readonly top: number };
  readonly levels: readonly (0 | 2 | 3)[];
  /** Mean colour error of the view from the Sun against the starless image, per level. */
  readonly fitError: Readonly<Record<string, number>>;
};
