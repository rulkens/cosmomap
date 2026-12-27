import type { ComputePipelineSpec } from '../../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../../services/gpu/shaders/milkyWay/field/dustShapeBake.wesl?static';
import { DUST_SHAPE_BAKE_LAYOUT } from '../dustShapeBakeLayout';

export function dustShapeBakePipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustShapeBakePipe',
    layout: [DUST_SHAPE_BAKE_LAYOUT],
    compute: { module: SHADER, entryPoint: 'cs' },
  };
}
