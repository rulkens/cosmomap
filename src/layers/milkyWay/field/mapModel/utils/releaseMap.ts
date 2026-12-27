import type { GalaxyFieldHost } from '../../host/@types/GalaxyFieldHost';
import { releaseMapRig } from './releaseMapRig';

/** Map's off edge: its builds, renderers and textures go. */
export function releaseMap({ rig, field, map, patches }: GalaxyFieldHost): void {
  if (!rig.map.current) return;
  map.column.release();
  releaseMapRig(rig, patches.stop());
  map.ledger.keys.clear();
  map.committed = null;
  // Map wrote the component buffers and ISM textures Field's rows fill, so they owe their work again.
  field.ledger.keys.clear();
}
