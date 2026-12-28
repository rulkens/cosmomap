import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/drawnMaps.wesl?static';
import type { DrawnEntry } from '../../@types/entries/DrawnEntry';
import { DRAWN_LAYOUTS } from '../layouts/drawnLayouts';

export function drawnPipeline(entryPoint: DrawnEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [DRAWN_LAYOUTS[entryPoint]],
    compute: { module: SHADER, entryPoint },
  };
}
