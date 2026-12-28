import type { ComputePipelineSpec } from '../../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../../services/gpu/shaders/milkyWay/field/dustMapColumnBake.wesl?static';
import { DUST_COLUMN_BAKE_LAYOUT } from '../dustColumnBakeLayout';

export function dustColumnBakePipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustColumnBakePipe',
    layout: [DUST_COLUMN_BAKE_LAYOUT],
    compute: { module: SHADER, entryPoint: 'cs' },
  };
}
