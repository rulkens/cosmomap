import type { ComputePipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../services/gpu/shaders/milkyWay/field/youngClumpBake.wesl?static';
import { YOUNG_CLUMP_BAKE_LAYOUTS } from '../layouts/youngClumpBakeLayouts';

export function youngClumpBakePipeline(
  entry: keyof typeof YOUNG_CLUMP_BAKE_LAYOUTS,
): ComputePipelineSpec {
  return {
    label: `galaxy:youngClumpBake:${entry}`,
    layout: [YOUNG_CLUMP_BAKE_LAYOUTS[entry]],
    compute: { module: SHADER, entryPoint: entry },
  };
}
