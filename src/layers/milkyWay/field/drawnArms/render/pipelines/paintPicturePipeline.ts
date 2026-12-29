import type { ComputePipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/ComputePipelineSpec';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/drawnArms/paintPicture.wesl?static';
import type { PaintPictureEntry } from '../../@types/PaintPictureEntry';
import { PAINT_PICTURE_LAYOUT } from '../layouts/paintPictureLayout';

export function paintPicturePipeline(entryPoint: PaintPictureEntry): ComputePipelineSpec {
  return {
    label: `galaxy:drawnArms:${entryPoint}`,
    layout: [PAINT_PICTURE_LAYOUT],
    compute: { module: SHADER, entryPoint },
  };
}
