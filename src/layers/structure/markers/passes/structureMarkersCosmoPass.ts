import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { StructureShowKey } from '../@types/StructureShowKey';
import type { StructureRuntime } from '../../@types/StructureRuntime';
import { createStructureMarkersPass } from '../render/createStructureMarkersPass';
import { structureMarkersPlanner } from '../../frame';

/**
 * halo + ring draws for the COSMO-slab structure categories
 * into the hdr layer (additive halos tone-map alongside the point sprites), after the
 * cosmic-web-density upsample; see `createStructureMarkersPass`.
 */
export function structureMarkersCosmoPass(
  runtime: StructureRuntime,
): ContentPass<StructureShowKey> {
  return createStructureMarkersPass({
    name: 'structure-markers-cosmo',
    fade: 'cosmicStructure',
    renderer: runtime.cosmoRenderer,
    batch: runtime.cosmoBatch,
    planner: structureMarkersPlanner(runtime, 'cosmicStructure'),
  });
}
