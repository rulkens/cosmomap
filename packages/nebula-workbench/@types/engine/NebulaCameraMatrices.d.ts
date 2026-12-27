import type { Vec3 } from '@cosmomap/shared/src/@types/math/Vec3';

export type NebulaCameraMatrices = {
  /** World (Mpc from the Sun) to clip, composed in f64. */
  readonly viewProj: Float32Array;
  readonly cameraPosWorld: Vec3;
  /** Focal length in the pixels of a target of the given height. */
  readonly pxPerRad: number;
};
