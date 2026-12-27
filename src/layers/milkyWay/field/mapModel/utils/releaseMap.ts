import type { GalaxyFieldHost } from '../../host/@types/GalaxyFieldHost';
import { MAP_STAGES } from '../data/mapStages.constants';
import { releaseMapRig } from './releaseMapRig';

/**
 * Map's off edge: its builds, renderers and textures go, and with them its claim on the shared
 * "what is drawn".
 */
export function releaseMap({ rig, field, map, patches }: GalaxyFieldHost): void {
  if (!rig.map.current) return;
  map.column.release();
  releaseMapRig(rig, patches.stop());
  // Map's rows filled textures that are gone, so they all owe their work again.
  if (field.ledger.table === MAP_STAGES) field.ledger.keys.clear();
  if (field.committed?.input.model === 'map') field.committed = null;
}
