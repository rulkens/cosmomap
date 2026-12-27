import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { NebulaPipelineOptions } from '../../@types/NebulaPipelineOptions';
import VERTEX from '../../../../../services/gpu/shaders/nebula/vertex.wesl?static';
import FRAGMENT from '../../../../../services/gpu/shaders/nebula/fragment.wesl?static';
import { VOLUME_CORNER_LAYOUT } from '../../../../../services/gpu/renderers/volumeField/render/layouts/volumeCornerLayout';
import { WEIGHTED_ADDITIVE_BLEND } from '../../../../../services/gpu/renderers/volumeField/data/weightedAdditiveBlend.constants';
import { NEBULA_FIELD_LAYOUT } from '../layouts/nebulaFieldLayout';
import { NEBULA_REGION_LAYOUT } from '../layouts/nebulaRegionLayout';

/** One REGION variant of the march, adding into the running mean at the pass's blend constant. */
export function nebulaMarchPipeline(opts: NebulaPipelineOptions): RenderPipelineSpec {
  return {
    label: `nebula-march-pipeline-region${opts.region}`,
    layout: [NEBULA_FIELD_LAYOUT, NEBULA_REGION_LAYOUT],
    vertex: { module: VERTEX, entryPoint: 'vs_main', buffers: VOLUME_CORNER_LAYOUT },
    fragment: {
      module: FRAGMENT,
      entryPoint: 'fs_main',
      constants: { REGION: opts.region },
      targets: [{ format: opts.targetFormat, blend: WEIGHTED_ADDITIVE_BLEND }],
    },
    // Back faces only: they cover the box from inside and out.
    primitive: { topology: 'triangle-list', cullMode: 'front' },
  };
}
