import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import VS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/vertexLight.wesl?static';
import FS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/youngFragment.wesl?static';
import { MAP_PREVIEW_LIGHT_LAYOUT } from '../layouts/mapPreviewLightLayout';

/** The young stars and line light of the light map, in colour; it binds what the light preview does. */
export function mapPreviewYoungPipeline(canvasFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:mapPreviewYoungPipe',
    layout: [MAP_PREVIEW_LIGHT_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: { module: FS, entryPoint: 'fs', targets: [{ format: canvasFormat }] },
    primitive: { topology: 'triangle-list' },
  };
}
