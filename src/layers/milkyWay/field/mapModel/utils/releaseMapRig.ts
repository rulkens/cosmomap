import { destroyRenderer } from '../../../../../services/gpu/destroyRenderer';
import type { FieldRig } from '../../stages/@types/FieldRig';

/** Destroys the Map rig. The painter's and quilt's buffers go once `patchesIdle`: a run under way uses them. */
export function releaseMapRig(rig: FieldRig, patchesIdle: Promise<void>): void {
  const held = rig.map.current;
  if (!held) return;
  rig.map.current = null;
  destroyRenderer(held.draw);
  destroyRenderer(held.column);
  destroyRenderer(held.net);
  void patchesIdle.then(() => {
    destroyRenderer(held.painter);
    destroyRenderer(held.patches);
  });
}
