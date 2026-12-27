import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { GalaxyHostTuning } from './GalaxyHostTuning';
import type { FieldEncodeArgs } from '../../render/@types/FieldEncodeArgs';
import type { FieldFramePlan } from '../../@types/FieldFramePlan';
import type { FieldModelSync } from './FieldModelSync';
import type { FieldTargetId } from '../../@types/FieldTargetId';
import type { GalaxyFieldHost } from './GalaxyFieldHost';
import type { GalaxyFieldRenderTargets } from '../../@types/GalaxyFieldRenderTargets';

/** All a host calls of one model. `plan`, `encode` and `composite` need a drawable `sync`. */
export type FieldModelRow<Tuning extends GalaxyHostTuning = GalaxyHostTuning> = {
  /** The slot this model lands in, and what to ask it for. */
  readonly slot: (host: GalaxyFieldHost) => AssetSlot<unknown, unknown>;
  readonly request: (tuning: Tuning) => unknown;
  readonly sync: (
    host: GalaxyFieldHost,
    tuning: Tuning,
    requestRender: () => void,
  ) => FieldModelSync;
  readonly plan: (
    host: GalaxyFieldHost,
    tuning: Tuning,
    targetIds: readonly FieldTargetId[],
    eye: Readonly<Vec3>,
  ) => FieldFramePlan;
  /** True = another frame is needed. */
  readonly encode: (
    encoder: GPUCommandEncoder,
    host: GalaxyFieldHost,
    args: Omit<FieldEncodeArgs, 'tuning'> & { readonly tuning: Tuning },
  ) => boolean;
  readonly composite: (
    pass: GPURenderPassEncoder,
    /** `encodeMapComposites`' own. */
    composite: (pass: GPURenderPassEncoder, view: GPUTextureView) => void,
    host: GalaxyFieldHost,
    plan: FieldFramePlan,
    targets: GalaxyFieldRenderTargets,
    sharpen?: boolean,
    /** `encodeMapComposites`' own. */
    split?: (part: 'starPoints' | 'rest') => GPURenderPassEncoder,
  ) => GPURenderPassEncoder;
  /** `encodeMapStarGlow`'s own: nothing for a model without points. */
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
