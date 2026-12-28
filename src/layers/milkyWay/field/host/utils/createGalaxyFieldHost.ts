import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';
import type { createMapPart } from '../../mapModel/createMapPart';
import { createFieldModelSlot } from '../../model/utils/createFieldModelSlot';
import { createFieldRig } from '../../stages/utils/createFieldRig';
import { createFieldState } from '../../stages/utils/createFieldState';

/**
 * A field host that holds and compiles nothing until a model's sync asks. `onLanded` is called
 * when a GPU build lands, `onModel` when a slot's model does. A host given no `createMap` draws
 * Field alone; it is handed in so that this module does not load Map's code.
 */
export function createGalaxyFieldHost(
  device: GPUDevice,
  formats: Parameters<typeof createFieldRig>[1],
  onLanded: () => void,
  onModel: () => void,
  createMap: typeof createMapPart | null,
): GalaxyFieldHost {
  const rig = createFieldRig(device, formats);
  return {
    rig,
    field: createFieldState(rig.ism, onLanded),
    modelSlot: createFieldModelSlot(onModel),
    map: createMap && createMap(rig, onLanded, onModel),
  };
}
