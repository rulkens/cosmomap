import { ready } from '../../../../../services/gpu/ready';
import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';

/** The renderers a drawable Field has compiled; Map draws with them too. */
export function compiledFieldRenderers({ rig }: GalaxyFieldHost) {
  const { device } = rig.field;
  return { field: ready(device, rig.field)!, ism: ready(device, rig.ism)! };
}
