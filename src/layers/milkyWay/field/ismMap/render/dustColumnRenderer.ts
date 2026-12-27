import { createRenderer } from '../../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../../services/gpu/rendererDef';
import { keyed } from '../../../../../services/gpu/resources/keyed';
import { storageBuffer } from '../../../../../services/gpu/resources/storageBuffer';
import { uniformBuffer } from '../../../../../services/gpu/resources/uniformBuffer';
import { ISM_MAP_DUST_SHAPE_LEVELS } from '../data/ismMapDustShape.constants';
import { ISM_MAP_DUST_WINDOW_TILES_PER_FRAME } from '../data/ismMapDustWindow.constants';
import type { DustColumnRenderer } from '../@types/DustColumnRenderer';
import { dustColumnBakePipeline } from './dustColumn/pipelines/dustColumnBakePipeline';
import { dustColumnMipPipeline } from './dustColumn/pipelines/dustColumnMipPipeline';
import { dustShapeBakePipeline } from './dustColumn/pipelines/dustShapeBakePipeline';
import { dustShapeMipPipeline } from './dustColumn/pipelines/dustShapeMipPipeline';
import { dustWindowBakePipeline } from './dustColumn/pipelines/dustWindowBakePipeline';
import { dustWindowMipPipeline } from './dustColumn/pipelines/dustWindowMipPipeline';
import { ismDustColumnTexture } from './textures/ismDustColumnTexture';
import { ismDustShapeTexture } from './textures/ismDustShapeTexture';
import { ismDustWindowTexture } from './textures/ismDustWindowTexture';

/** dustColumnRenderer: the ISM map's dust as the column, shape volume and camera window Map reads. */
export function createDustColumnRenderer(device: GPUDevice): DustColumnRenderer {
  return createRenderer(
    device,
    rendererDef({
      label: 'dustColumn',
      pipelines: {
        dustColumnBake: dustColumnBakePipeline(),
        dustColumnMip: dustColumnMipPipeline(),
        dustShapeBake: dustShapeBakePipeline(),
        dustShapeMip: dustShapeMipPipeline(),
        dustWindowBake: dustWindowBakePipeline(),
        dustWindowMip: dustWindowMipPipeline(),
      },
      resources: {
        dustColumn: keyed(() => ({ texture: ismDustColumnTexture() })),
        dustShape: keyed((_name, side: number) => ({ texture: ismDustShapeTexture(side) })),
        dustShapeScratch: keyed((side) => ({
          buffer: storageBuffer(
            // Mip 0, the largest: four bytes a column a layer, rows of at least 256 bytes.
            Math.max(Number(side) * 4, 256) * Number(side) * (ISM_MAP_DUST_SHAPE_LEVELS - 1),
            {
              copySource: true,
            },
          ),
        })),
        dustShapeParams: uniformBuffer(16),
        dustWindow: keyed((_name, side: number) => ({ texture: ismDustWindowTexture(side) })),
        dustWindowParams: uniformBuffer(32),
        dustWindowTiles: storageBuffer(ISM_MAP_DUST_WINDOW_TILES_PER_FRAME * 8),
      },
    }),
  );
}
