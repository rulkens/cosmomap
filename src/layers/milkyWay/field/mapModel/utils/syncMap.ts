import { ready } from '../../../../../services/gpu/ready';
import { rendererFailed } from '../../../../../services/gpu/rendererFailed';
import { sameRequest } from '../../../../../utils/loading/sameRequest';
import type { MapHostTuning } from '../../host/@types/MapHostTuning';
import { ensureDustMaps } from '../../ismMap/resident/utils/ensureDustMaps';
import type { FieldRig } from '../../stages/@types/FieldRig';
import type { FieldState } from '../../stages/@types/FieldState';
import type { FieldSyncResult } from '../../stages/@types/FieldSyncResult';
import { runFieldStages } from '../../stages/utils/runFieldStages';
import { startFieldVolumeBake } from '../../stages/utils/startFieldVolumeBake';
import { MAP_STAGES } from '../data/mapStages.constants';
import type { MapState } from '../@types/MapState';
import { ensureMapRig } from './ensureMapRig';
import { mapWorkOf } from './mapWorkOf';
import { nextMapWork } from './nextMapWork';

/**
 * Map's reconcile, once a frame. `map.committed` moves only to a model whose dust column has
 * landed, and everything read off it is rebuilt and submitted here, before the frame's own
 * encoder: no frame shows one galaxy's light over another's dust.
 */
export function syncMap(
  rig: FieldRig,
  field: FieldState,
  map: MapState,
  tuning: MapHostTuning,
  requestRender: () => void,
): FieldSyncResult {
  // Map writes the ISM textures the fluid does: its run stops, and Field's next sync maps again.
  if (field.ismMap.lastRequest() !== null) field.ismMap.release();
  const next = map.modelSlot.current();
  if (!field.active) {
    if (map.modelSlot.state().kind === 'idle') return { pending: false, rebuilt: {} };
    field.active = true;
    startFieldVolumeBake(rig, field, requestRender);
  }
  const { device } = rig.field;
  const maps = ensureMapRig(rig);
  const draw = ready(device, maps.draw);
  const bake = ready(device, maps.column);
  const splats = ready(device, rig.field);
  const volumes = ready(device, rig.volumes);
  const ism = ready(device, rig.ism);
  const compiling = field.bake.running || splats === null;
  const waiting = { pending: true, rebuilt: {} };
  if (!volumes || !ism) return waiting;
  if (!draw || !bake) {
    // A failed compile is never retried, so there is nothing left to wait for.
    const failed = rendererFailed(device, maps.draw) || rendererFailed(device, maps.column);
    return failed ? { pending: false, rebuilt: {} } : waiting;
  }

  if (next) {
    const wanted = mapWorkOf(next);
    const kind = map.column.state().kind;
    const loading = kind === 'loading' || kind === 'committing';
    const done = map.column.current();
    const builtFrom = done && map.assets.get(done.request);
    const { draw, start } = nextMapWork({
      drawn: map.committed && mapWorkOf(map.committed),
      built: builtFrom ? { asset: builtFrom, request: done.request } : null,
      wanted,
      loading,
      failed: kind === 'error' && sameRequest(map.column.lastRequest(), wanted.request),
    });
    map.committed = draw?.asset ?? null;
    if (start) {
      map.assets.set(start.request, start.asset);
      void map.column.load(start.request);
    }
  }
  const { committed } = map;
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
    ism,
    map: { draw: maps.draw, column: bake },
    dust: column && net ? { net, column } : null,
  };
  const synced = runFieldStages(MAP_STAGES, map.ledger, ctx, 'sync');
  const behind = map.column.state().kind !== 'error' && committed !== next;
  return { pending: compiling || behind, rebuilt: synced };
}
