import type { ComputePipelineSpec } from '../../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../../services/gpu/shaders/milkyWay/field/dustShapeBake.wesl?static';
import { DUST_SHAPE_MIP_LAYOUT } from '../dustShapeMipLayout';

export function dustShapeMipPipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustShapeMipPipe',
    layout: [DUST_SHAPE_MIP_LAYOUT],
    compute: { module: SHADER, entryPoint: 'csMip' },
  };
}
