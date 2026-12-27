import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import { createAssetSlot } from '../../../../../../packages/shared/src/services/loading/AssetSlot';
import { runTask } from '../../../../../services/taskPool/runTask';
import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';
import { drawnArmsRequestOf } from '../../drawnArms/utils/drawnArmsRequestOf';
import type { MapModel } from '../@types/MapModel';
import type { MapModelAsset } from '../@types/MapModelAsset';
import type { MapModelInput } from '../@types/MapModelInput';

/**
 * `createFieldModelSlot`, for Map. Where a galaxy's arms ask for light of their own it is
 * generated first (`generate`).
 */
export function createMapModelSlot(
  requestRender: () => void,
  generate: (request: DrawnArmsRequest) => Promise<GeneratedMaps | null>,
): AssetSlot<MapModelAsset | null, Omit<MapModelInput, 'generated'> | 'v1'> {
  const slot: ReturnType<typeof createMapModelSlot> = createAssetSlot({
    name: 'milkyWay:mapModel',
    fetch: async (request, signal) => {
      if (request === 'v1') return null;
      const drawn = drawnArmsRequestOf(request.galaxy);
      const input = { ...request, generated: drawn ? await generate(drawn) : null };
      signal.throwIfAborted();
      const held = slot.current();
      const reply = await runTask('mapModel', input, held?.seq ?? -1);
      const model = { ...held?.model, ...reply.changed } as MapModel;
      return { input, model, seq: reply.seq };
    },
    commit: async () => requestRender(),
  });
  return slot;
}
