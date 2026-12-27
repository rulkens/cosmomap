import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';
import { DUST_PATCHES_DRAFT_COARSE } from '../../dustPatches/data/dustPatches.constants';
import { generateDrawnMaps } from '../../dustPatches/render/jobs/generateDrawnMaps';
import { createPatchGenerator } from '../../dustPatches/utils/createPatchGenerator';
import { createFieldModelSlot } from '../../model/utils/createFieldModelSlot';
import { createMapModelSlot } from '../../mapModel/utils/createMapModelSlot';
import { ensureMapRig } from '../../mapModel/utils/ensureMapRig';
import { createMapState } from '../../mapModel/utils/createMapState';
import { createFieldRig } from '../../stages/utils/createFieldRig';
import { createFieldState } from '../../stages/utils/createFieldState';

/**
 * A field host that holds and compiles nothing until a model's sync asks. `onLanded` is called
 * when a GPU build lands, `onModel` when a slot's model does.
 */
export function createGalaxyFieldHost(
  device: GPUDevice,
  formats: Parameters<typeof createFieldRig>[1],
  onLanded: () => void,
  onModel: () => void = onLanded,
): GalaxyFieldHost {
  const rig = createFieldRig(device, formats);
  const maps = (request: DrawnArmsRequest, coarse: 1 | typeof DUST_PATCHES_DRAFT_COARSE) => {
    const { patches, painter } = ensureMapRig(rig);
    return generateDrawnMaps(patches, painter, request, { coarse });
  };
  const patches = createPatchGenerator(
    (request) => maps(request, DUST_PATCHES_DRAFT_COARSE),
    (request) => maps(request, 1),
    () => mapSlot.forceReload(),
  );
  const mapSlot = createMapModelSlot(onModel, patches.generate);
  return {
    rig,
    field: createFieldState(rig.ism, onLanded),
    map: createMapState(mapSlot, () => ensureMapRig(rig).net, onLanded),
    modelSlot: createFieldModelSlot(onModel),
    patches,
  };
}
