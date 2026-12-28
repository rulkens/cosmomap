import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustNet/dustNet.wesl?static';
import type { DustNetPass } from '../../@types/DustNetPass';
import { DUST_NET_LAYOUT } from '../layouts/dustNetLayout';

export function dustNetPipeline(entryPoint: DustNetPass['entry']): ComputePipelineSpec {
  return {
    label: `galaxy:dustNet:${entryPoint}`,
    layout: [DUST_NET_LAYOUT],
    compute: { module: SHADER, entryPoint },
  };
}
