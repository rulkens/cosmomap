import VERTEX from '../../../../shaders/additiveUpsample/vertex.wesl?static';
import FRAGMENT from '../../../../shaders/additiveUpsample/fragment.wesl?static';
import type { RenderPipelineSpec } from '../../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { TargetFormatOptions } from '../../../../../../@types/rendering/TargetFormatOptions';
import { PREMULTIPLIED_OVER_BLEND } from '../../../../lib/blendStates';
import { UPSAMPLE_LAYOUT } from '../layouts/upsampleLayout';

// The offscreen holds premultiplied colour and opacity, so it goes over what is already in HDR.
export function overUpsamplePipeline(opts: TargetFormatOptions): RenderPipelineSpec {
  return {
    label: 'overUpsample-pipeline',
    layout: [UPSAMPLE_LAYOUT],
    vertex: { module: VERTEX, entryPoint: 'vs' },
    fragment: {
      module: FRAGMENT,
      entryPoint: 'fs',
      targets: [{ format: opts.targetFormat, blend: PREMULTIPLIED_OVER_BLEND }],
    },
    primitive: { topology: 'triangle-list' },
  };
}
