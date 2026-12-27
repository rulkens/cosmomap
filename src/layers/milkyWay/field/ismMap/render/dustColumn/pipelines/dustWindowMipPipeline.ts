import type { ComputePipelineSpec } from '../../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../../services/gpu/shaders/milkyWay/field/dustWindowBake.wesl?static';
import { DUST_WINDOW_MIP_LAYOUT } from '../dustWindowMipLayout';

export function dustWindowMipPipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustWindowMipPipe',
    layout: [DUST_WINDOW_MIP_LAYOUT],
    compute: { module: SHADER, entryPoint: 'csMip' },
  };
}
