import type { Renderer } from '../../../../@types/rendering/Renderer';
import { createRenderer } from '../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../services/gpu/rendererDef';
import { storageBuffer } from '../../../../services/gpu/resources/storageBuffer';
import { uniformBuffer } from '../../../../services/gpu/resources/uniformBuffer';
import SHADER from '../../../../services/gpu/shaders/milkyWay/field/youngClumpBake.wesl?static';
import type { YoungClumpBakeDef } from '../mapModel/@types/YoungClumpBakeDef';
import { STAR_BLOCK_SLOPES } from '../data/starBlock.constants';
import { YOUNG_CLUMP_DEPTH, YOUNG_CLUMP_SIDE } from '../data/youngClump.constants';
import { youngClumpBakePipeline } from './pipelines/youngClumpBakePipeline';

/** youngClumpBakeRenderer: the compute passes that fill the young clumping's two textures. */
export function createYoungClumpBakeRenderer(device: GPUDevice): Renderer<YoungClumpBakeDef> {
  const plane = YOUNG_CLUMP_SIDE ** 2 * 4;
  const slopes = STAR_BLOCK_SLOPES ** 2;
  // Each mip halves the plan and the columns of slopes: an eighth of the one before.
  const level = (mip: number) => storageBuffer((plane * slopes) / 8 ** mip);
  return createRenderer(
    device,
    rendererDef({
      label: 'youngClumpBake',
      pipelines: {
        shiftAlong: youngClumpBakePipeline('shiftAlong'),
        shiftDown: youngClumpBakePipeline('shiftDown'),
        halve: youngClumpBakePipeline('halve'),
        sumPlanes: youngClumpBakePipeline('sumPlanes'),
        total: youngClumpBakePipeline('total'),
        encode: youngClumpBakePipeline('encode'),
      },
      resources: {
        params: uniformBuffer(SHADER.structs.YoungClumpBakeParams.uniform.size),
        weights: storageBuffer(YOUNG_CLUMP_DEPTH * 4),
        field: storageBuffer(plane * YOUNG_CLUMP_DEPTH),
        alongX: storageBuffer(plane * YOUNG_CLUMP_DEPTH),
        columns: level(0),
        column1: level(1),
        column2: level(2),
        column3: level(3),
        column4: level(4),
        planeMeans: storageBuffer(slopes * 4),
        mean: storageBuffer(4, { copySource: true }),
        // Rows are padded to the copy's 256 bytes.
        stored: storageBuffer(256 * YOUNG_CLUMP_SIDE * slopes, { copySource: true }),
      },
    }),
  );
}
