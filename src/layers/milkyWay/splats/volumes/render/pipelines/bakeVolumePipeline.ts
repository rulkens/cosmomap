import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import type { BakeVolumePipelineOptions } from '../../@types/BakeVolumePipelineOptions';
import { NOISE_VOLUME_BAKES } from '../../data/noiseVolumeBakes.constants';
import { BAKE_VOLUME_LAYOUT } from '../layouts/bakeVolumeLayout';

export function bakeVolumePipeline({ volume }: BakeVolumePipelineOptions): ComputePipelineSpec {
  return {
    label: `galaxy:${volume}BakePipe`,
    layout: [BAKE_VOLUME_LAYOUT],
    compute: { module: NOISE_VOLUME_BAKES[volume].shader, entryPoint: 'cs' },
  };
}
