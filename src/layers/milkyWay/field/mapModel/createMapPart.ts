import type { DrawnArmsRequest } from '../drawnArms/@types/DrawnArmsRequest';
import { DUST_PATCHES_DRAFT_COARSE } from '../dustPatches/data/dustPatches.constants';
import { generateDrawnMaps } from '../dustPatches/render/jobs/generateDrawnMaps';
import { createPatchGenerator } from '../dustPatches/utils/createPatchGenerator';
import type { FieldRig } from '../stages/@types/FieldRig';
import type { MapPart } from '../host/@types/MapPart';
import { MAP_MODEL_ROW } from './data/mapModelRow.constants';
import { createMapModelSlot } from './utils/createMapModelSlot';
import { createMapState } from './utils/createMapState';
import { ensureMapRig } from './utils/ensureMapRig';

/**
 * Map's share of a host, and the one door to Map's code: the app loads this module on demand.
 * `onLanded` and `onModel` are `createGalaxyFieldHost`'s.
 */
export function createMapPart(rig: FieldRig, onLanded: () => void, onModel: () => void): MapPart {
  const maps = (request: DrawnArmsRequest, coarse: 1 | typeof DUST_PATCHES_DRAFT_COARSE) => {
    const { patches, painter } = ensureMapRig(rig);
    return generateDrawnMaps(patches, painter, request, { coarse });
  };
  const patches = createPatchGenerator(
    (request) => maps(request, DUST_PATCHES_DRAFT_COARSE),
    (request) => maps(request, 1),
    () => modelSlot.forceReload(),
  );
  const modelSlot = createMapModelSlot(onModel, patches.generate);
  const state = createMapState(modelSlot, () => ensureMapRig(rig).net, onLanded);
  return { row: MAP_MODEL_ROW, state, patches };
}
