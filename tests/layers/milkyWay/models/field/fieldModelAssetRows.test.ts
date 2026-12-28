import { fake } from '../../../../helpers/fake';
/**
 * fieldModelAssetRows — the field model loads once the camera has left the Sun's neighbourhood and
 * not at the home view (the boot freeze), and a dust toggle reloads it in place: the committed
 * model keeps serving until the new one lands.
 */
import { describe, expect, it, vi } from 'vitest';
import { evaluateRows } from '../../../../../src/services/engine/wiring/reevaluateDemand';
import { evaluateAssetDemand } from '../../../../../src/services/engine/wiring/evaluateAssetDemand';
import { fieldModelAssetRows } from '../../../../../src/layers/milkyWay/models/field/fieldModelAssetRows';
import { createFieldModelSlot } from '../../../../../src/layers/milkyWay/models/field/model/utils/createFieldModelSlot';
import { milkyWayFieldHostTuningFor } from '../../../../../src/layers/milkyWay/models/field/host/utils/milkyWayFieldHostTuningFor';
import { fieldMixtureInputOf } from '../../../../../src/layers/milkyWay/models/field/stages/utils/fieldMixtureInputOf';
import { milkyWayVisibility } from '../../../../../src/layers/milkyWay/visibility';
import { initialState } from '../../../../../src/layers/milkyWay/state/milkyWay/initialState';
import { CONST_J2000 } from '../../../../../src/data/time/constJ2000';
import { sameRequest } from '../../../../../src/utils/loading/sameRequest';
import type { EngineState } from '../../../../../src/@types/engine/state/EngineState';
import type { DemandCtx } from '../../../../../src/@types/loading/DemandCtx';
import type { EngineSettingsState } from '../../../../../src/@types/settings/EngineSettingsState';
import type { MilkyWayRuntime } from '../../../../../src/layers/milkyWay/@types/MilkyWayRuntime';
import type { UiState } from '../../../../../src/@types/ui/UiState';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';

// The loop's own snapshot needs a whole engine; the row's demand only reads where the camera is.
vi.mock('../../../../../src/services/engine/wiring/buildDemandCtx', () => ({
  buildDemandCtx: (state: { settings: EngineSettingsState }) =>
    demandCtx(state.settings, [0.01, 0, 0]),
}));

const fieldTuningFor = milkyWayFieldHostTuningFor();
const slot = createFieldModelSlot(() => {});
const fieldInputFor = (dust: boolean) => fieldMixtureInputOf(fieldTuningFor(dust));
const [ROW] = fieldModelAssetRows({
  fieldHost: { modelSlot: slot },
  fieldTuningFor,
} as MilkyWayRuntime);

const settingsWith = (dust: boolean, renderer: 'v1' | 'v2' = 'v2') =>
  fake<Readonly<EngineSettingsState>>({
    milkyWay: { ...initialState, renderer, field: { ...initialState.field, dust } },
  });

function demandCtx(settings: Readonly<EngineSettingsState>, cameraPosMpc: Vec3): DemandCtx {
  return {
    settings,
    ui: { paletteOpen: false } as Readonly<UiState>,
    slotState: () => 'idle',
    cameraPosMpc,
    simDays: CONST_J2000,
    drawPxPerRad: 0,
    tier: 'medium',
    selectedKinds: new Set(),
  };
}

function verdict(cameraPosMpc: Vec3) {
  return evaluateAssetDemand(ROW!, demandCtx(settingsWith(true), cameraPosMpc), milkyWayVisibility);
}

describe('fieldModelAssetRows', () => {
  it('the field model slot loads when milkyWayDisk becomes visible and not before', () => {
    expect(verdict([0, 0, 0]).demand).toBe(false);
    expect(verdict([0.01, 0, 0]).demand).toBe(true);
  });

  it('with the v1 renderer selected the field model never loads and the v1 disk fades in without waiting', async () => {
    const v1 = ROW!.req({ tier: 'medium', settings: settingsWith(true, 'v1') });
    expect(v1).toBe('v1');
    const fresh = createFieldModelSlot(() => {});
    await fresh.load(v1 as 'v1');
    // Ready at once with nothing built: the gate on `milkyWayDisk` is open for v1's cloud.
    expect(fresh.state().kind).toBe('ready');
    expect(fresh.current()).toBeNull();
  });

  it('a dust toggle reloads in place and keeps the old model drawing until the new one commits', async () => {
    const req = (dust: boolean) => ROW!.req({ tier: 'medium', settings: settingsWith(dust) });
    // A fresh outer object each call, stable values inside: the slot's sameRequest reads it as equal.
    expect(req(true)).not.toBe(req(true));
    expect(sameRequest(req(true), req(true))).toBe(true);
    expect(sameRequest(req(true), req(false))).toBe(false);

    const withDust = fieldInputFor(true);
    const withoutDust = fieldInputFor(false);
    await slot.load(withDust);
    const first = slot.current();
    expect(first?.input).toBe(withDust);

    const reload = slot.load(withoutDust);
    expect(slot.current()).toBe(first);
    await reload;
    expect(slot.current()?.input).toBe(withoutDust);
    // The worker answered the second request with a delta against the first: what the toggle
    // left alone keeps its identity.
    expect(slot.current()?.model.dustHeaderLanes).not.toBe(first?.model.dustHeaderLanes);
    expect(slot.current()?.model.armForcing).toBe(first?.model.armForcing);
  });

  it('switching to v1 and back loads the field model again', async () => {
    const live = createFieldModelSlot(() => {});
    const [row] = fieldModelAssetRows({
      fieldHost: { modelSlot: live },
      fieldTuningFor,
    } as MilkyWayRuntime);
    const frame = (renderer: 'v1' | 'v2') =>
      evaluateRows(
        fake<EngineState>({
          tier: 'medium',
          settings: settingsWith(true, renderer),
          visibilityEntries: milkyWayVisibility,
          subsystems: { assetQueue: { enqueueMany: () => {}, drop: () => {} } },
        }),
        [row!],
      );
    await live.load(row!.req({ tier: 'medium', settings: settingsWith(true) }) as never);

    frame('v1');
    await vi.waitFor(() => expect(live.current()).toBeNull());
    frame('v2');
    await vi.waitFor(() => expect(live.current()).not.toBeNull());
  });
});
