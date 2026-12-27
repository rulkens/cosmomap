import type { Vec2 } from '../../../packages/shared/src/@types/math/Vec2';

/** The targets a bench's bloom reads and writes: its HDR scene and the mip pyramid. */
export type BloomTargets = {
  readonly sceneTex: GPUTexture;
  /** `bloom0`..`bloom4`, finest first; a resize reallocates them. */
  readonly bloomMips: readonly GPUTexture[];
  readonly bloomTexelSize: (level: number) => Vec2;
};
