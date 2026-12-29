import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/ringSums.wesl?static';
import type { RingSumsEntry } from '../../@types/entries/RingSumsEntry';
import { RING_SUMS_LAYOUT } from '../layouts/ringSumsLayout';

export function ringSumsPipeline(entryPoint: RingSumsEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [RING_SUMS_LAYOUT],
    compute: { module: SHADER, entryPoint },
  };
}
