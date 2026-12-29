import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/amounts.wesl?static';
import type { AmountsEntry } from '../../@types/entries/AmountsEntry';
import { AMOUNTS_LAYOUTS } from '../layouts/amountsLayouts';

export function amountsPipeline(entryPoint: AmountsEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [AMOUNTS_LAYOUTS[entryPoint]],
    compute: { module: SHADER, entryPoint },
  };
}
