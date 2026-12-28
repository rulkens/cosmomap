import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/detail.wesl?static';
import type { DetailEntry } from '../../@types/entries/DetailEntry';
import { DETAIL_LAYOUTS } from '../layouts/detailLayouts';

export function detailPipeline(entryPoint: DetailEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [DETAIL_LAYOUTS[entryPoint]],
    compute: { module: SHADER, entryPoint },
  };
}
