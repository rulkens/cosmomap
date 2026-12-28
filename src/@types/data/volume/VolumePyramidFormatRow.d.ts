import type { VolumePyramidFormat } from './VolumePyramidFormat';

export type VolumePyramidFormatRow<F extends VolumePyramidFormat = VolumePyramidFormat> = {
  readonly format: F;
  /** Whether level 0 exists as bricks in this format; without them the base is all there is. */
  readonly bricks: boolean;
  readonly gpuFormat: GPUTextureFormat;
  /** Texels per block side in x and y; blocks are 2D, one z-slice deep. */
  readonly blockEdge: 1 | 4 | 6;
  /** All required before a 3D texture of this format may be created. */
  readonly features: readonly GPUFeatureName[];
  /** One block that decodes to 0. An all-zero ASTC block is an error block, not zero. */
  readonly zeroBlock: Uint8Array;
};
