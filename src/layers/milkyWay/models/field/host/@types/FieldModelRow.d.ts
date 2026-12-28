import type { Vec3 } from '../../../../../../../packages/shared/src/@types/math/Vec3';
import type { FieldHostTuning } from './FieldHostTuning';
import type { FieldEncodeArgs } from '../../render/@types/FieldEncodeArgs';
import type { SplatFramePlan } from '../../../../splats/@types/SplatFramePlan';
import type { FieldModelSync } from './FieldModelSync';
import type { SplatTargetId } from '../../../../splats/@types/SplatTargetId';
import type { GalaxyFieldHost } from './GalaxyFieldHost';
import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';
import type { SplatRenderTargets } from '../../../../splats/@types/SplatRenderTargets';

/** All a host calls of its model. `plan`, `encode` and `composite` need a drawable `sync`. */
export type FieldModelRow = {
  /** The slot this model lands in, and what to ask it for. */
  readonly slot: (host: GalaxyFieldHost) => GalaxyFieldHost['modelSlot'];
  readonly request: (tuning: FieldHostTuning) => GalaxyFieldMixtureInput;
  readonly sync: (
    host: GalaxyFieldHost,
    tuning: FieldHostTuning,
    requestRender: () => void,
  ) => FieldModelSync;
  readonly plan: (
    host: GalaxyFieldHost,
    tuning: FieldHostTuning,
    targetIds: readonly SplatTargetId[],
    eye: Readonly<Vec3>,
  ) => SplatFramePlan;
  readonly encode: (
    encoder: GPUCommandEncoder,
    host: GalaxyFieldHost,
    args: FieldEncodeArgs,
  ) => void;
  /** `draw` composites one target's view. */
  readonly composite: (
    plan: SplatFramePlan,
    targets: SplatRenderTargets,
    draw: (view: GPUTextureView) => void,
  ) => void;
  /** The field's off edge. A second call does nothing. */
  readonly release: (host: GalaxyFieldHost) => void;
};
