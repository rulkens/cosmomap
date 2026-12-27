import { ready } from '../../../../../services/gpu/ready';
import { rendererFailed } from '../../../../../services/gpu/rendererFailed';
import { sameRequest } from '../../../../../utils/loading/sameRequest';
import type { AssetSlot } from '../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import type { FieldHostTuning } from '../../host/@types/FieldHostTuning';
import { ensureDustMaps } from '../../ismMap/resident/utils/ensureDustMaps';
import type { FieldRig } from '../../stages/@types/FieldRig';
import type { FieldState } from '../../stages/@types/FieldState';
import type { FieldSyncResult } from '../../stages/@types/FieldSyncResult';
import { enterStageTable } from '../../stages/utils/enterStageTable';
import { runFieldStages } from '../../stages/utils/runFieldStages';
import { startFieldVolumeBake } from '../../stages/utils/startFieldVolumeBake';
import { MAP_STAGES } from '../data/mapStages.constants';
import type { MapState } from '../@types/MapState';
import { ensureMapRig } from './ensureMapRig';
import { mapWorkOf } from './mapWorkOf';
import { nextMapWork } from './nextMapWork';

/**
 * Map's reconcile, once a frame. `state.committed` moves only to a model whose dust column has
 * landed, and everything read off it is rebuilt and submitted here, before the frame's own
 * encoder: no frame shows one galaxy's light over another's dust.
 */
export function syncMap(
  rig: FieldRig,
  state: FieldState,
  map: MapState,
  tuning: FieldHostTuning,
  modelSlot: AssetSlot<FieldModelAsset | null, unknown>,
  requestRender: () => void,
): FieldSyncResult {
  // Map writes the ISM textures the fluid does: its run stops, and Field's next sync maps again.
  if (state.ismMap.lastRequest() !== null) state.ismMap.release();
  if (state.committed && state.committed.input.model !== 'map') state.committed = null;
  const next = modelSlot.current();
  if (!state.active) {
    if (modelSlot.state().kind === 'idle') return { pending: false, rebuilt: {} };
    state.active = true;
    startFieldVolumeBake(rig, state, requestRender);
  }
  const { device } = rig.field;
  const maps = ensureMapRig(rig);
  const draw = ready(device, maps.draw);
  const bake = ready(device, maps.column);
  const field = ready(device, rig.field);
  const volumes = ready(device, rig.volumes);
  const ism = ready(device, rig.ism);
  const placement = ready(device, rig.placement);
  const compiling = state.bake.running || field === null;
  const waiting = { pending: true, rebuilt: {} };
  if (!volumes || !ism || !placement) return waiting;
  if (!draw || !bake) {
    // A failed compile is never retried, so there is nothing left to wait for.
    const failed = rendererFailed(device, maps.draw) || rendererFailed(device, maps.column);
    return failed ? { pending: false, rebuilt: {} } : waiting;
  }

  // A model the worker built for another row is not Map's to draw.
  if (next?.input.model === 'map') {
    const wanted = mapWorkOf(next);
    const kind = map.column.state().kind;
    const loading = kind === 'loading' || kind === 'committing';
    const done = map.column.current();
    const builtFrom = done && map.assets.get(done.request);
    const { draw, start } = nextMapWork({
      drawn: state.committed && mapWorkOf(state.committed),
      built: builtFrom ? { asset: builtFrom, request: done.request } : null,
      wanted,
      loading,
      failed: kind === 'error' && sameRequest(map.column.lastRequest(), wanted.request),
    });
    state.committed = draw?.asset ?? null;
    if (start?.request) {
      map.assets.set(start.request, start.asset);
      void map.column.load(start.request);
    }
  }
  const { committed } = state;
  if (!committed) return { ...waiting, pending: next !== null || compiling };

  ensureDustMaps(maps.column, tuning.render);

  const column = map.column.current();
  const usable = column && sameRequest(column.request, mapWorkOf(committed).request);
  const net = usable ? ready(device, maps.net) : null;
  const ctx = {
    device,
    input: committed.input,
    model: committed.model,
    field: rig.field,
    volumes,
    ism,
    placement,
    dust: column && net ? { net, column } : null,
    map: { draw: maps.draw, column: bake },
    ismMap: state.ismMap,
  };
  enterStageTable(state.ledger, MAP_STAGES);
  const synced = runFieldStages(MAP_STAGES, state.ledger, ctx, 'sync');
  const rebuilt = { ...synced, ...runFieldStages(MAP_STAGES, state.ledger, ctx, 'step') };
  const behind = map.column.state().kind !== 'error' && committed !== next;
  return { pending: compiling || behind, rebuilt };
}
