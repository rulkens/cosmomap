import type { ComputePipelineSpec } from '../../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../../services/gpu/shaders/milkyWay/field/dustMapColumnBake.wesl?static';
import { DUST_COLUMN_MIP_LAYOUT } from '../dustColumnMipLayout';

export function dustColumnMipPipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustColumnMipPipe',
    layout: [DUST_COLUMN_MIP_LAYOUT],
    compute: { module: SHADER, entryPoint: 'csMip' },
  };
}
