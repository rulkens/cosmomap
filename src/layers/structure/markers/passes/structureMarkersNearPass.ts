import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { StructureShowKey } from '../@types/StructureShowKey';
import type { StructureRuntime } from '../../@types/StructureRuntime';
import { createStructureMarkersPass } from '../render/createStructureMarkersPass';
import { structureMarkersPlanner } from '../../frame';

/** the NEAR0-slab marker pass; see `createStructureMarkersPass`. */
export function structureMarkersNearPass(runtime: StructureRuntime): ContentPass<StructureShowKey> {
  return createStructureMarkersPass({
    name: 'structure-markers-near',
    fade: 'milkyWayStructure',
    renderer: runtime.nearRenderer,
    batch: runtime.nearBatch,
    planner: structureMarkersPlanner(runtime, 'milkyWayStructure'),
  });
}
