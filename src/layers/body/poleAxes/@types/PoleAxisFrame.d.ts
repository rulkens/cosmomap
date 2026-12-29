import type { Vec2 } from '../../../../../packages/shared/src/@types/math/Vec2';
import type { OccluderSpheres } from '../../../../@types/rendering/OccluderSpheres';
import type { BodyMapLayers } from '../../../../@types/rendering/resources/BodyMapLayers';
import type { SampledDepthBinding } from '../../../../@types/rendering/SampledDepthBinding';

/** What one view's axes are projected and occluded with. */
export type PoleAxisFrame = {
  /** Rebased about the eye. */
  readonly vp: Float32Array;
  readonly viewportPx: Vec2;
  readonly pxPerRad: number;
  readonly occluders: OccluderSpheres;
  readonly depth: SampledDepthBinding;
  /** The ring renderer's maps: its strip, or a transparent 1x1 until that has loaded. */
  readonly ringMaps: BodyMapLayers;
};
