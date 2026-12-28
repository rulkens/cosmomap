import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';
import { createFieldModelSlot } from '../../model/utils/createFieldModelSlot';
import { createFieldRig } from '../../stages/utils/createFieldRig';
import { createFieldState } from '../../stages/utils/createFieldState';

/**
 * A field host that holds and compiles nothing until a model's sync asks. `onLanded` is called
 * when a GPU build lands, `onModel` when the slot's model does.
 */
export function createGalaxyFieldHost(
  device: GPUDevice,
  formats: Parameters<typeof createFieldRig>[1],
  onLanded: () => void,
  onModel: () => void,
): GalaxyFieldHost {
  const rig = createFieldRig(device, formats);
  return {
    rig,
    field: createFieldState(rig.ism, onLanded),
    modelSlot: createFieldModelSlot(onModel),
  };
}
