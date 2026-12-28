import { createRenderer } from '../../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../../services/gpu/rendererDef';
import { keyed } from '../../../../../services/gpu/resources/keyed';
import { storageBuffer } from '../../../../../services/gpu/resources/storageBuffer';
import { mapPreviewDustPipeline } from './pipelines/mapPreviewDustPipeline';
import { mapPreviewDustWhitePipeline } from './pipelines/mapPreviewDustWhitePipeline';
import { mapPreviewLightPipeline } from './pipelines/mapPreviewLightPipeline';
import { mapPreviewLightWhitePipeline } from './pipelines/mapPreviewLightWhitePipeline';
import { mapPreviewYoungPipeline } from './pipelines/mapPreviewYoungPipeline';
import { mapPreviewYoungWhitePipeline } from './pipelines/mapPreviewYoungWhitePipeline';
import type { FieldOverlayRenderer } from '../@types/FieldOverlayRenderer';
import { ismMapPresentPipeline } from './pipelines/ismMapPresentPipeline';
import { orientationPresentPipeline } from './pipelines/orientationPresentPipeline';

/** fieldOverlayRenderer: the tool's diagnostic overlays, kept apart from the field so the app never compiles them. */
export function createFieldOverlayRenderer(
  device: GPUDevice,
  hdrFormat: GPUTextureFormat,
  canvasFormat: GPUTextureFormat,
): FieldOverlayRenderer {
  return createRenderer(
    device,
    rendererDef({
      label: 'fieldOverlay',
      pipelines: {
        ismMapPresent: ismMapPresentPipeline(hdrFormat),
        orientationPresent: orientationPresentPipeline(hdrFormat),
        mapPreviewDust: mapPreviewDustPipeline(canvasFormat),
        mapPreviewDustWhite: mapPreviewDustWhitePipeline(),
        mapPreviewLight: mapPreviewLightPipeline(canvasFormat),
        mapPreviewLightWhite: mapPreviewLightWhitePipeline(),
        mapPreviewYoung: mapPreviewYoungPipeline(canvasFormat),
        mapPreviewYoungWhite: mapPreviewYoungWhitePipeline(),
      },
      resources: { white: keyed(() => ({ level: storageBuffer(4) })) },
    }),
  );
}
