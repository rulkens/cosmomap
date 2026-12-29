import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { OccluderSpheres } from '../../../../@types/rendering/OccluderSpheres';
import type { SampledDepthBinding } from '../../../../@types/rendering/SampledDepthBinding';

/** What one view's axes are projected and occluded with. */
export type PoleAxisFrame = {
  /** Rebased about the eye. */
  readonly vp: Float32Array;
  readonly viewportPx: Vec2;
  readonly pxPerRad: number;
  readonly occluders: OccluderSpheres;
  readonly depth: SampledDepthBinding;
  /** The ring renderer's radial strip; absent until it has loaded. */
  readonly ringStrip: GPUTexture | undefined;
  /** The show entry's value, over each axis's own opacity. */
  readonly fade: number;
};
