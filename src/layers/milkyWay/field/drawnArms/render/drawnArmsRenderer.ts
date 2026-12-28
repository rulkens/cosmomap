import { createRenderer } from '../../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../../services/gpu/rendererDef';
import { storageBuffer } from '../../../../../services/gpu/resources/storageBuffer';
import { uniformBuffer } from '../../../../../services/gpu/resources/uniformBuffer';
import SHADER from '../../../../../services/gpu/shaders/milkyWay/drawnArms/paintPicture.wesl?static';
import type { DrawnArmsRenderer } from '../@types/DrawnArmsRenderer';
import { paintPicturePipeline } from './pipelines/paintPicturePipeline';

/** drawnArmsRenderer: the crude picture of a drawn galaxy, painted from its arms. */
export function createDrawnArmsRenderer(device: GPUDevice): DrawnArmsRenderer {
  const table = () => storageBuffer({ resizable: true, initialBytes: 16 });
  return createRenderer(
    device,
    rendererDef({
      label: 'drawnArms',
      pipelines: {
        arms: paintPicturePipeline('arms'),
        ringRowsArms: paintPicturePipeline('ringRowsArms'),
        ringMeansArms: paintPicturePipeline('ringMeansArms'),
        light: paintPicturePipeline('light'),
        ringRowsDust: paintPicturePipeline('ringRowsDust'),
        ringMeansDust: paintPicturePipeline('ringMeansDust'),
        finish: paintPicturePipeline('finish'),
      },
      resources: {
        params: uniformBuffer(SHADER.structs.PaintPictureParams.uniform.size),
        points: table(),
        armList: table(),
        rings: table(),
        sums: table(),
        disc: table(),
        picture: storageBuffer({ resizable: true, initialBytes: 16, copySource: true }),
        rowRings: table(),
        means: table(),
      },
    }),
  );
}
