import type { PoleAxisRenderer } from '../@types/PoleAxisRenderer';
import VERTEX from '../../../../services/gpu/shaders/bodies/poleAxis/vertex.wesl?static';
import { createRenderer } from '../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../services/gpu/rendererDef';
import { scratch } from '../../../../services/gpu/resources/scratch';
import { textureSpec } from '../../../../services/gpu/resources/textureSpec';
import { uniformBuffer } from '../../../../services/gpu/resources/uniformBuffer';
import { vertexBuffer } from '../../../../services/gpu/resources/vertexBuffer';
import { TRAIL_OCCLUSION_UNIFORMS } from '../../../../services/gpu/renderers/bodies/render/uniforms/trailOcclusionUniforms';
import { RING_MAP_SAMPLER } from '../../rings/render/samplers/ringMapSampler';
import { RING_PLACEHOLDER_TEXTURE } from '../../rings/render/textures/ringPlaceholderTexture';
import { POLE_AXIS_ROWS } from '../data/poleAxisRows.constants';
import { POLE_AXIS_VERTEX_LAYOUT } from './layouts/poleAxisVertexLayout';
import { poleAxisPipeline } from './pipelines/poleAxisPipeline';

/**
 * poleAxisRenderer: each body's spin axis as a screen-space line in the depthless HDR accumulation,
 * under the same occlusion as the orbit trails (lib/trailOcclusion.wesl owns group 0 bindings 0-1;
 * ours start at binding 2). One instance per `POLE_AXIS_ROWS` row, so the capacity is that table's length.
 */
export function createPoleAxisRenderer(
  device: GPUDevice,
  targetFormat: GPUTextureFormat,
): PoleAxisRenderer {
  const max = POLE_AXIS_ROWS.length;
  return createRenderer(
    device,
    rendererDef({
      label: 'poleAxes',
      pipelines: { axes: poleAxisPipeline({ targetFormat }) },
      resources: {
        occluders: uniformBuffer(TRAIL_OCCLUSION_UNIFORMS.size),
        uniforms: uniformBuffer(VERTEX.structs.PoleAxisUniforms.uniform.size),
        instances: vertexBuffer(max * POLE_AXIS_VERTEX_LAYOUT[0].arrayStride),
        ringSampler: RING_MAP_SAMPLER,
        placeholderRing: textureSpec(RING_PLACEHOLDER_TEXTURE),
        south: scratch({ floats: max * 3 }),
        north: scratch({ floats: max * 3 }),
        color: scratch({ floats: max * 3 }),
        opacity: scratch({ floats: max }),
        ringRadii: scratch({ floats: max * 2 }),
      },
    }),
  );
}
