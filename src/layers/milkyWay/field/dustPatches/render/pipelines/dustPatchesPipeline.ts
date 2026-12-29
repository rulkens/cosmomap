import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/dustPatches.wesl?static';
import type { DustPatchesEntry } from '../../@types/entries/DustPatchesEntry';
import { DUST_PATCHES_LAYOUT } from '../layouts/dustPatchesLayout';

export function dustPatchesPipeline(entryPoint: DustPatchesEntry): ComputePipelineSpec {
  return {
    label: `galaxy:dustPatches:${entryPoint}`,
    layout: [DUST_PATCHES_LAYOUT],
    compute: { module: SHADER, entryPoint },
  };
}
