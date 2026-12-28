import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/light.wesl?static';
import type { LightEntry } from '../../@types/entries/LightEntry';
import { LIGHT_LAYOUTS } from '../layouts/lightLayouts';

export function lightPipeline(entryPoint: LightEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [LIGHT_LAYOUTS[entryPoint]],
    compute: { module: SHADER, entryPoint },
  };
}
