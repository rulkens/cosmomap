import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/dustMapLayer/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/dustMapLayer/fragment.wesl?static';
import { DUST_LAYER_LAYOUT } from '../layouts/dustLayerLayout';

/** A fullscreen triangle writing the four slice optical depths the splat pipeline would accumulate. */
export function dustLayerPipeline(dustMapFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:dustLayerPipe',
    layout: [DUST_LAYER_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: { module: FS, entryPoint: 'fs', targets: [{ format: dustMapFormat }] },
    primitive: { topology: 'triangle-list' },
  };
}
