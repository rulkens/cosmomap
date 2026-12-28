import type { SplatFramePlan } from '../../../../splats/@types/SplatFramePlan';
import type { SplatTargetId } from '../../../../splats/@types/SplatTargetId';
import type { GalaxyCamera } from '../../../../splats/@types/GalaxyCamera';
import type { SplatRenderTargets } from '../../../../splats/@types/SplatRenderTargets';
import type { FieldHostTuning } from '../../host/@types/FieldHostTuning';

/** One view's field encode: the planner's tuning and plan, that view's camera and targets, and the alpha and exposure it is drawn at. */
export type FieldEncodeArgs = {
  readonly tuning: FieldHostTuning;
  readonly plan: SplatFramePlan;
  readonly camera: GalaxyCamera;
  /** The user's exposure knob alone. */
  readonly exposure: number;
  /** The caller's visibility alpha: it scales the picture, so the cut floor follows it. */
  readonly fade: number;
  readonly targets: SplatRenderTargets;
  readonly timestampWrites?: (id: SplatTargetId) => GPURenderPassTimestampWrites | undefined;
};
