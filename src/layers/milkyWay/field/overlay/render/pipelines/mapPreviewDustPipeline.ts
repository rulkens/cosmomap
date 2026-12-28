import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import VS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/vertexDust.wesl?static';
import FS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/dustFragment.wesl?static';
import { MAP_PREVIEW_DUST_LAYOUT } from '../layouts/mapPreviewDustLayout';

/** The dust map lying on the disc, opaque, straight onto the canvas. */
export function mapPreviewDustPipeline(canvasFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:mapPreviewDustPipe',
    layout: [MAP_PREVIEW_DUST_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: { module: FS, entryPoint: 'fs', targets: [{ format: canvasFormat }] },
    primitive: { topology: 'triangle-list' },
  };
}
