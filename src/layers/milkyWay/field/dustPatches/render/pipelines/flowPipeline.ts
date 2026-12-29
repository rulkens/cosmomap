import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/flow.wesl?static';
import type { FlowEntry } from '../../@types/entries/FlowEntry';
import { FLOW_LAYOUTS } from '../layouts/flowLayouts';

export function flowPipeline(entryPoint: FlowEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [FLOW_LAYOUTS[entryPoint]],
    compute: { module: SHADER, entryPoint },
  };
}
