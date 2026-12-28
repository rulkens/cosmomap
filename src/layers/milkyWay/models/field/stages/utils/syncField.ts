import { ready } from '../../../../../../services/gpu/ready';
import type { FieldRig } from '../@types/FieldRig';
import type { FieldState } from '../@types/FieldState';
import type { FieldModelSync } from '../../@types/FieldModelSync';
import type { FieldRebuilt } from '../@types/FieldRebuilt';
import { GALAXY_FIELD_STAGES } from '../../data/galaxyFieldStages.constants';
import type { FieldModelTuning } from '../../@types/FieldModelTuning';
import { ensureIsmMapResources } from '../../ismMap/resident/utils/ensureIsmMapResources';
import { ismMapGridRadiusOrDefault } from '../../ismMap/utils/ismMapGridRadiusOrDefault';
import type { AssetSlot } from '../../../../../../../packages/shared/src/@types/loading/AssetSlot';
import type { FieldModelAsset } from '../../@types/FieldModelAsset';
import { fieldStageContext } from './fieldStageContext';
import { runStages } from '../../../build/utils/runStages';
import { startFieldVolumeBake } from './startFieldVolumeBake';
import { startStarGrainBake } from './startStarGrainBake';

const LOADING: ReadonlySet<string> = new Set(['loading', 'committing']);
const NOTHING: Omit<FieldModelSync, 'frame'> = { pending: false, rebuilt: {} };

/**
 * The whole reconcile of a field that is on, once a frame: the
 * first frame its model is requested allocates the ISM textures and starts the noise bake, so they
 * run beside the model's build, and a moved grain contrast starts the grain bake; each frame asks
 * for every renderer's pipelines (so they compile in parallel) and, once the model is committed
 * and the volumes, ISM and placement renderers are ready, runs the stage rows. Until then no row
 * runs and none records a key, so a row skipped while unready runs exactly once when ready, never
 * twice. `pending` is the loading vote.
 */
export function syncField(
  rig: FieldRig,
  state: FieldState,
  tuning: FieldModelTuning,
  modelSlot: AssetSlot<FieldModelAsset | null, unknown>,
  requestRender: () => void,
): Omit<FieldModelSync, 'frame'> {
  const committed = modelSlot.current();
  state.committed = committed;
  const { device } = rig.field;
  if (!state.active) {
    // No model requested (the disk is far from view, or v1): no field resources.
    if (modelSlot.state().kind === 'idle') return NOTHING;
    state.active = true;
    ensureIsmMapResources(rig.ism);
    startFieldVolumeBake(rig, state, requestRender);
  }
  const field = ready(device, rig.field);
  const volumes = ready(device, rig.volumes);
  const ism = ready(device, rig.ism);
  const placement = ready(device, rig.placement);
  // One contrast knob serves the whole HII tier (`hiiTextureLanes`); the grain bakes it into the volume.
  startStarGrainBake(rig, state, tuning.field.hii.shells.textureContrast ?? 1, requestRender);
  const pending = state.bake.running || state.grain.running || field === null;
  if (committed === null) return { pending, rebuilt: {} };
  const { input } = committed;
  // Only a moved grid invalidates the CPU copy: content one rebuild stale over the same grid is kept.
  const grid = ismMapGridRadiusOrDefault(input.geometry);
  const copy = state.ismCopy.current();
  if (copy && (copy.rMin !== grid.rMin || copy.rMax !== grid.rMax)) state.ismCopy.release();

  if (volumes === null || ism === null || placement === null) return { pending: true, rebuilt: {} };

  const ctx = fieldStageContext(rig, state)!;
  const sync = runStages(GALAXY_FIELD_STAGES, state.ledger, ctx, 'sync');
  const step = runStages(GALAXY_FIELD_STAGES, state.ledger, ctx, 'step');
  const rebuilt: FieldRebuilt = { ...sync, ...step };
  if (rebuilt.ismMapGrid) void state.ismCopy.load(rebuilt.ismMapGrid);
  // A fluid run under way (the slot loading) holds the loading vote, so capture waits for the map.
  return { pending: pending || LOADING.has(state.ismMap.state().kind), rebuilt };
}
