import type { GalaxyFieldHost } from '../../host/@types/GalaxyFieldHost';
import { releaseMapRig } from './releaseMapRig';

/** Map's off edge: its builds, renderers and textures go. */
export function releaseMap({ rig, field, map }: GalaxyFieldHost): void {
  if (!rig.map.current) return;
  // Only Map's part makes the rig.
  const { state, patches } = map!;
  state.column.release();
  releaseMapRig(rig, patches.stop());
  state.ledger.keys.clear();
  state.committed = null;
  // Map wrote the component buffers and ISM textures Field's rows fill, so they owe their work again.
  field.ledger.keys.clear();
}
