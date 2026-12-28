import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import { ADDITIVE_BLEND } from '../../../../../services/gpu/lib/blendStates';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/lightMapLayer/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/lightMapLayer/fragment.wesl?static';
import { LIGHT_MAP_LAYER_LAYOUT } from '../layouts/lightMapLayerLayout';

export function lightMapLayerPipeline(hdrFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:lightMapLayerPipe',
    layout: [LIGHT_MAP_LAYER_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: {
      module: FS,
      entryPoint: 'fs',
      targets: [{ format: hdrFormat, blend: ADDITIVE_BLEND }],
    },
    primitive: { topology: 'triangle-list' },
  };
}
