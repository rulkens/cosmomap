import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/blur.wesl?static';
import type { BlurEntry } from '../../@types/entries/BlurEntry';
import { BLUR_LAYOUT } from '../layouts/blurLayout';

export function blurPipeline(entryPoint: BlurEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [BLUR_LAYOUT],
    compute: { module: SHADER, entryPoint },
  };
}
