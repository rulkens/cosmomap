import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import { createAssetSlot } from '../../../../../../packages/shared/src/services/loading/AssetSlot';
import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';
import { drawnArmsRequestOf } from '../../drawnArms/utils/drawnArmsRequestOf';
import { runTask } from '../../../../../services/taskPool/runTask';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { GalaxyFieldModel } from '../../@types/GalaxyFieldModel';
import type { GalaxyFieldMixtureInput } from '../../mixture/@types/GalaxyFieldMixtureInput';

/**
 * The field model's asset slot: request = the mixture input, value = the model built from it. Where
 * a galaxy's arms ask for light of their own it is generated first (`generate`). A
 * reload (a dust toggle, a knob) asks the worker for a delta against the committed model, whose
 * `seq` is the base, and lays it over that model so unmoved outputs keep their identity; the old
 * model serves until the new one lands, and the landing asks for a frame. A superseded request
 * whose result is dropped needs no undo: the next base no longer matches the worker's last reply,
 * so it is answered in full. A 'v1' request (v1 is selected) commits null at once without touching
 * the worker, so the gate it holds opens.
 */
export function createFieldModelSlot(
  requestRender: () => void,
  generate: (request: DrawnArmsRequest) => Promise<GeneratedMaps | null>,
): AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | 'v1'> {
  const slot: AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | 'v1'> = createAssetSlot({
    name: 'milkyWay:fieldModel',
    fetch: async (input, signal) => {
      if (input === 'v1') return null;
      const drawn = input.model === 'map' && input.galaxy ? drawnArmsRequestOf(input.galaxy) : null;
      const generated = drawn ? await generate(drawn) : null;
      signal.throwIfAborted();
      const held = slot.current();
      const reply = await runTask('fieldModel', { ...input, generated }, held?.seq ?? -1);
      const model = { ...held?.model, ...reply.changed } as GalaxyFieldModel;
      return { input, model, seq: reply.seq };
    },
    commit: async () => requestRender(),
  });
  return slot;
}
