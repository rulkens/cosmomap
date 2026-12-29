import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/hold.wesl?static';
import type { HoldEntry } from '../../@types/entries/HoldEntry';
import { HOLD_LAYOUT } from '../layouts/holdLayout';

export function holdPipeline(entryPoint: HoldEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [HOLD_LAYOUT],
    compute: { module: SHADER, entryPoint },
  };
}
