import type { RenderPipelineSpec } from '../../../../../../packages/shared/src/@types/rendering/pipelines/RenderPipelineSpec';
import type { SplatPipelineOptions } from '../@types/SplatPipelineOptions';
import { ADDITIVE_BLEND } from '../../../../../services/gpu/lib/blendStates';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/fieldSplat/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/fieldSplat/fragment.wesl?static';
import { FIELD_SPLAT_LAYOUT } from '../layouts/fieldSplatLayout';

export function fieldSplatPipeline({
  hdrFormat,
  mapLanes,
}: SplatPipelineOptions): RenderPipelineSpec {
  return {
    label: mapLanes ? 'galaxy:fieldSplatPipe:map' : 'galaxy:fieldSplatPipe',
    layout: [FIELD_SPLAT_LAYOUT],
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
