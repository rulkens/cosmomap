import type { SplatFramePlan } from '../../../../splats/@types/SplatFramePlan';
import type { SplatTargetId } from '../../../../splats/@types/SplatTargetId';
import type { GalaxyCamera } from '../../../../splats/@types/GalaxyCamera';
import type { SplatRenderTargets } from '../../../../splats/@types/SplatRenderTargets';
import type { FieldModelTuning } from '../../@types/FieldModelTuning';

/** One view's field encode: the frame's tuning and plan, that view's camera and targets, and the alpha it is drawn at. */
export type FieldEncodeArgs = {
  readonly tuning: FieldModelTuning;
  readonly plan: SplatFramePlan;
  readonly camera: GalaxyCamera;
  /** The caller's visibility alpha: it scales the picture, so the cut floor follows it. */
  readonly fade: number;
  readonly targets: SplatRenderTargets;
  readonly timestampWrites?: (id: SplatTargetId) => GPURenderPassTimestampWrites | undefined;
};
