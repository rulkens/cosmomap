import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { PoleAxisPipelineOptions } from '../../@types/PoleAxisPipelineOptions';
import VERTEX from '../../../../../services/gpu/shaders/bodies/poleAxis/vertex.wesl?static';
import FRAGMENT from '../../../../../services/gpu/shaders/bodies/poleAxis/fragment.wesl?static';
import { ADDITIVE_BLEND } from '../../../../../services/gpu/lib/blendStates';
import { POLE_AXIS_LAYOUT } from '../layouts/poleAxisLayout';
import { POLE_AXIS_VERTEX_LAYOUT } from '../layouts/poleAxisVertexLayout';

/** Additive screen-space axis quads. No depthStencil: the HDR target has no depth attachment. */
export function poleAxisPipeline(opts: PoleAxisPipelineOptions): RenderPipelineSpec {
  return {
    label: 'pole-axis-pipeline',
    layout: [POLE_AXIS_LAYOUT],
    vertex: { module: VERTEX, entryPoint: 'vs', buffers: POLE_AXIS_VERTEX_LAYOUT },
    fragment: {
      module: FRAGMENT,
      entryPoint: 'fs',
      targets: [{ format: opts.targetFormat, blend: ADDITIVE_BLEND }],
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
  };
}
