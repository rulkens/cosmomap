import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/starPoints/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/starPoints/fragment.wesl?static';
import { ADDITIVE_BLEND } from '../../../../../services/gpu/lib/blendStates';
import { STAR_POINTS_LAYOUT } from '../layouts/starPointsLayout';

/** The disc's clumps and single stars added into HDR over the composite. */
export function starPointsPipeline(hdrFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:starPointsPipe',
    layout: [STAR_POINTS_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: {
      module: FS,
      entryPoint: 'fs',
      targets: [{ format: hdrFormat, blend: ADDITIVE_BLEND }],
    },
    primitive: { topology: 'triangle-strip' },
  };
}
