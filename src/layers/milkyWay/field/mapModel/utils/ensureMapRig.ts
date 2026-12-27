import { createDrawnArmsRenderer } from '../../drawnArms/render/drawnArmsRenderer';
import { createDustNetRenderer } from '../../dustNet/render/dustNetRenderer';
import { createDustPatchesRenderer } from '../../dustPatches/render/dustPatchesRenderer';
import { createDustColumnRenderer } from '../../ismMap/render/dustColumnRenderer';
import { writeStarBlock } from '../../render/jobs/writeStarBlock';
import { writeYoungClump } from '../../render/jobs/writeYoungClump';
import { createMapDrawRenderer } from '../../render/mapDrawRenderer';
import type { FieldRig } from '../../stages/@types/FieldRig';
import type { MapRig } from '../frame/@types/MapRig';

/** The Map rig, made on the first ask, with the textures that depend on no galaxy on their way. */
export function ensureMapRig(rig: FieldRig): MapRig {
  if (rig.map.current) return rig.map.current;
  const { device } = rig.field;
  const made = {
    draw: createMapDrawRenderer(device, rig.formats),
    column: createDustColumnRenderer(device),
    net: createDustNetRenderer(device),
    patches: createDustPatchesRenderer(device),
    painter: createDrawnArmsRenderer(device),
  };
  rig.map.current = made;
  void writeStarBlock(made.draw);
  void writeYoungClump(made.draw);
  return made;
}
