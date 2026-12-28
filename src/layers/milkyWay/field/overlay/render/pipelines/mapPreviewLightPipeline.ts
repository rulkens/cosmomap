import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import VS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/vertexLight.wesl?static';
import FS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/lightFragment.wesl?static';
import { MAP_PREVIEW_LIGHT_LAYOUT } from '../layouts/mapPreviewLightLayout';

/** The light map lying on the disc, opaque, straight onto the canvas. */
export function mapPreviewLightPipeline(canvasFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:mapPreviewLightPipe',
    layout: [MAP_PREVIEW_LIGHT_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: { module: FS, entryPoint: 'fs', targets: [{ format: canvasFormat }] },
    primitive: { topology: 'triangle-list' },
  };
}
