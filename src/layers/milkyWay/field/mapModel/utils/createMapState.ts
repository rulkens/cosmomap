import { createAssetSlot } from '../../../../../../packages/shared/src/services/loading/AssetSlot';
import { runTask } from '../../../../../services/taskPool/runTask';
import { buildDustColumn } from '../../dustNet/render/jobs/buildDustColumn';
import type { DustNetRenderer } from '../../dustNet/@types/DustNetRenderer';
import { createDustWindowState } from '../../dustWindow/utils/createDustWindowState';
import type { MapState } from '../@types/MapState';

export function createMapState(
  modelSlot: MapState['modelSlot'],
  dustNet: () => DustNetRenderer,
  requestRender: () => void,
): MapState {
  const column: MapState['column'] = createAssetSlot({
    name: 'galaxy:mapDustColumn',
    fetch: async (request, signal) => {
      const inputs = await runTask('dustNetInputs', request);
      signal.throwIfAborted();
      const slot = column.current()?.slot === 'a' ? 'b' : 'a';
      return { ...(await buildDustColumn(dustNet(), inputs, slot, signal)), request };
    },
    commit: async () => requestRender(),
    retry: () => 'give-up',
  });
  return {
    modelSlot,
    column,
    assets: new WeakMap(),
    committed: null,
    ledger: { keys: new Map(), tokens: new Map() },
    dustWindow: createDustWindowState(),
  };
}
