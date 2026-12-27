import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { FieldHostTuning } from './FieldHostTuning';
import type { FieldEncodeArgs } from '../../render/@types/FieldEncodeArgs';
import type { FieldFramePlan } from '../../@types/FieldFramePlan';
import type { FieldModelSync } from './FieldModelSync';
import type { FieldTargetId } from '../../@types/FieldTargetId';
import type { GalaxyFieldHost } from './GalaxyFieldHost';
import type { GalaxyFieldRenderTargets } from '../../@types/GalaxyFieldRenderTargets';

/** All a host calls of one model. `plan`, `encode` and `composite` need a drawable `sync`. */
export type FieldModelRow = {
  readonly sync: (
    host: GalaxyFieldHost,
    tuning: FieldHostTuning,
    requestRender: () => void,
  ) => FieldModelSync;
  readonly plan: (
    host: GalaxyFieldHost,
    tuning: FieldHostTuning,
    targetIds: readonly FieldTargetId[],
    eye: Readonly<Vec3>,
  ) => FieldFramePlan;
  /** True = another frame is needed. */
  readonly encode: (
    encoder: GPUCommandEncoder,
    host: GalaxyFieldHost,
    args: FieldEncodeArgs,
  ) => boolean;
  readonly composite: (
    pass: GPURenderPassEncoder,
    /** `encodeFieldComposites`' own. */
    composite: (pass: GPURenderPassEncoder, view: GPUTextureView) => void,
    host: GalaxyFieldHost,
    plan: FieldFramePlan,
    targets: GalaxyFieldRenderTargets,
    sharpen?: boolean,
    /** `encodeFieldComposites`' own. */
    split?: (part: 'starPoints' | 'rest') => GPURenderPassEncoder,
  ) => GPURenderPassEncoder;
  /** `encodeFieldStarGlow`'s own: nothing for a model without points. */
  readonly glow: (
    pass: GPURenderPassEncoder,
    host: GalaxyFieldHost,
    plan: FieldFramePlan,
    targets: GalaxyFieldRenderTargets,
    bloomAbove: number,
    sharpen: boolean,
  ) => void;
  readonly release: (host: GalaxyFieldHost) => void;
};
