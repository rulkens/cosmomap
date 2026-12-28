import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/dustSharpen/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/dustSharpen/fragment.wesl?static';
import { ADDITIVE_BLEND } from '../../../../../services/gpu/lib/blendStates';
import { DUST_SHARPEN_LAYOUT } from '../layouts/dustSharpenLayout';

/** The field target added into HDR, sharpened by the column map (in place of the upsample). */
export function dustSharpenPipeline(hdrFormat: GPUTextureFormat): RenderPipelineSpec {
  return {
    label: 'galaxy:dustSharpenPipe',
    layout: [DUST_SHARPEN_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: {
      module: FS,
      entryPoint: 'fs',
      targets: [{ format: hdrFormat, blend: ADDITIVE_BLEND }],
    },
    primitive: { topology: 'triangle-list' },
  };
}
