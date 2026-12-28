import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/dustWhite.wesl?static';
import { MAP_PREVIEW_DUST_WHITE_LAYOUT } from '../layouts/mapPreviewDustWhiteLayout';

export function mapPreviewDustWhitePipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:mapPreviewDustWhitePipe',
    layout: [MAP_PREVIEW_DUST_WHITE_LAYOUT],
    compute: { module: SHADER, entryPoint: 'cs' },
  };
}
