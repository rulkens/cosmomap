import type { ComputePipelineSpec } from '../../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../../services/gpu/shaders/milkyWay/field/dustWindowBake.wesl?static';
import { DUST_WINDOW_BAKE_LAYOUT } from '../dustWindowBakeLayout';

export function dustWindowBakePipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustWindowBakePipe',
    layout: [DUST_WINDOW_BAKE_LAYOUT],
    compute: { module: SHADER, entryPoint: 'cs' },
  };
}
