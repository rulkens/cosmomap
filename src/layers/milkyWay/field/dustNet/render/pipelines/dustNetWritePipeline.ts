import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustNet/dustNetWrite.wesl?static';
import { DUST_NET_WRITE_LAYOUT } from '../layouts/dustNetWriteLayout';

export function dustNetWritePipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:dustNet:write',
    layout: [DUST_NET_WRITE_LAYOUT],
    compute: { module: SHADER, entryPoint: 'cs' },
  };
}
