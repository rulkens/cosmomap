import type { MilkyWayCloudTuning } from '../../../../@types/settings/MilkyWayCloudTuning';
import type { GalaxyModel } from '../@types/GalaxyModel';
import type { GalaxyFrame } from '../@types/GalaxyFrame';
import type { MilkyWayCloudGeneration } from './@types/MilkyWayCloudGeneration';
import { ready } from '../../../../services/gpu/ready';
import { rendererFailed } from '../../../../services/gpu/rendererFailed';
import { destroyRenderer } from '../../../../services/gpu/destroyRenderer';
import { createMilkyWayCloudRenderer } from './render/milkyWayCloudRenderer';
import { encodeSpritesStars } from './render/encode/encodeSpritesStars';
import { drawMilkyWayCloudDust } from './render/draw/drawMilkyWayCloudDust';
import { MILKY_WAY_AGGREGATE_TARGET } from './render/milkyWayAggregateTarget';
import { reconcileMilkyWayCloud } from './utils/reconcileMilkyWayCloud';
import { releaseMilkyWayCloud } from './utils/releaseMilkyWayCloud';

/** The point sprites: a cloud generated on the GPU, its stars summed offscreen, its dust at full size. */
export function createSpritesModel(
  device: GPUDevice,
  targetFormat: GPUTextureFormat,
): GalaxyModel<MilkyWayCloudTuning> {
  const renderer = createMilkyWayCloudRenderer(device, { targetFormat });
  const generation: MilkyWayCloudGeneration = {
    buffers: null,
    starCount: 0,
    inFlight: false,
    released: false,
  };
  return {
    sync(tuning) {
      generation.released = false;
      reconcileMilkyWayCloud(renderer, generation, tuning.starCount);
      const cloud = ready(device, renderer);
      const { buffers, inFlight } = generation;
      const frame: GalaxyFrame | null =
        cloud === null || buffers === null
          ? null
          : {
              encode: (encoder, view) => encodeSpritesStars(encoder, cloud, view, tuning, buffers),
              composite(pass, view, add) {
                add(view.targets.viewOf(MILKY_WAY_AGGREGATE_TARGET.id));
                // After the stars, so the dust multiplies their light too.
                drawMilkyWayCloudDust(pass, cloud, {
                  vp: view.viewProj,
                  viewportPx: view.canvasSizePx,
                  pxPerRad: view.pxPerRad,
                  camPosModel: view.camera.eye,
                  model: view.model,
                  fadeAlpha: view.fade,
                  tuning,
                  buffers,
                });
              },
            };
      return { pending: inFlight || (cloud === null && !rendererFailed(device, renderer)), frame };
    },
    release: () => releaseMilkyWayCloud(generation),
    destroy() {
      releaseMilkyWayCloud(generation);
      destroyRenderer(renderer);
    },
  };
}
