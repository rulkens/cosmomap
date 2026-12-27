import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/lightWhite.wesl?static';
import { MAP_PREVIEW_LIGHT_WHITE_LAYOUT } from '../layouts/mapPreviewLightWhiteLayout';

export function mapPreviewYoungWhitePipeline(): ComputePipelineSpec {
  return {
    label: 'galaxy:mapPreviewYoungWhitePipe',
    layout: [MAP_PREVIEW_LIGHT_WHITE_LAYOUT],
    compute: { module: SHADER, entryPoint: 'csYoung' },
  };
}
