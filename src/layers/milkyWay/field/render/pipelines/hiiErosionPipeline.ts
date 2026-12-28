import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { SplatPipelineOptions } from '../@types/SplatPipelineOptions';
import { ADDITIVE_BLEND } from '../../../../../services/gpu/lib/blendStates';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/hiiSplat/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/hiiSplat/erosionFragment.wesl?static';
import { HII_EROSION_LAYOUT } from '../layouts/hiiErosionLayout';

/** Serves both the shells and the dig tiers. */
export function hiiErosionPipeline({
  hdrFormat,
  mapLanes,
}: SplatPipelineOptions): RenderPipelineSpec {
  return {
    label: mapLanes ? 'galaxy:hiiErosionPipe:map' : 'galaxy:hiiErosionPipe',
    layout: [HII_EROSION_LAYOUT],
    vertex: { module: VS, entryPoint: 'vs' },
    fragment: {
      module: FS,
      entryPoint: 'fs',
      constants: mapLanes ? { MAP_LANES: 1 } : undefined,
      targets: [{ format: hdrFormat, blend: ADDITIVE_BLEND }],
    },
    primitive: { topology: 'triangle-list' },
  };
}
