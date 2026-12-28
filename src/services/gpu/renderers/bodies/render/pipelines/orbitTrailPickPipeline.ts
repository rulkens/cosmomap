import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { OrbitTrailPickPipelineOptions } from '../../@types/OrbitTrailPickPipelineOptions';
import VERTEX from '../../../../shaders/bodies/orbitTrail/vertexPick.wesl?static';
import FRAGMENT from '../../../../shaders/bodies/orbitTrail/fragmentPick.wesl?static';
import { NEAR0 } from '../../../../../engine/frame/slabs';
import { pickDepthFormat } from '../../../../../engine/frame/pickProgram';
import { resolveDepthCompare } from '../../../../../../utils/gpu/resolveDepthCompare';
import { ORBIT_TRAIL_PICK_LAYOUT } from '../layouts/orbitTrailPickLayout';
import { ORBIT_TRAIL_PICK_VERTEX_LAYOUT } from '../layouts/orbitTrailPickVertexLayout';

/** r32uint (no blend: integer targets cannot), depth-tested in the NEAR0 pick target. */
export function orbitTrailPickPipeline(opts: OrbitTrailPickPipelineOptions): RenderPipelineSpec {
  return {
    label: 'orbit-trail-pick-pipeline',
    layout: [ORBIT_TRAIL_PICK_LAYOUT],
    vertex: { module: VERTEX, entryPoint: 'vsPick', buffers: ORBIT_TRAIL_PICK_VERTEX_LAYOUT },
    fragment: { module: FRAGMENT, entryPoint: 'fsPick', targets: [{ format: 'r32uint' }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: {
      format: pickDepthFormat(NEAR0),
      depthWriteEnabled: true,
      depthCompare: resolveDepthCompare('nearer', opts.reversedZ),
    },
  };
}
