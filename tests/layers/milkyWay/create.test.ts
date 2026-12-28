import { fake } from '../../helpers/fake';
/**
 * The Layer's one asset row, over what `create` hands it: the field's model loads once the camera
 * has left the Solar System and not at the home view (the boot freeze), a dust toggle reloads
 * it in place (the committed model keeps serving until the new one lands), and with another model
 * on the row commits at once, so the disk does not wait for a build.
 */
import { describe, expect, it, vi } from 'vitest';
import { evaluateRows } from '../../../src/services/engine/wiring/reevaluateDemand';
import { evaluateAssetDemand } from '../../../src/services/engine/wiring/evaluateAssetDemand';
import { create } from '../../../src/layers/milkyWay/create';
import { milkyWayLayer } from '../../../src/layers/milkyWay/layer';
import { fakeGpuDevice } from '../../helpers/gpu/fakeGpuDevice';
import { milkyWayVisibility } from '../../../src/layers/milkyWay/visibility';
import { initialState } from '../../../src/layers/milkyWay/state/milkyWay/initialState';
import { CONST_J2000 } from '../../../src/data/time/constJ2000';
import { sameRequest } from '../../../src/utils/loading/sameRequest';
import type { EngineState } from '../../../src/@types/engine/state/EngineState';
import type { DemandCtx } from '../../../src/@types/loading/DemandCtx';
import type { EngineSettingsState } from '../../../src/@types/settings/EngineSettingsState';
import type { AssetWiringRow } from '../../../src/@types/loading/AssetWiringRow';
import type { LayerCoreDeps } from '../../../src/@types/engine/layer/LayerCoreDeps';
import type { FieldModel } from '../../../src/layers/milkyWay/models/field/@types/FieldModel';
import type { GalaxyFieldMixtureInput } from '../../../src/layers/milkyWay/models/field/mixture/@types/GalaxyFieldMixtureInput';
import type { UiState } from '../../../src/@types/ui/UiState';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

// The loop's own snapshot needs a whole engine; the row's demand only reads where the camera is.
vi.mock('../../../src/services/engine/wiring/buildDemandCtx', () => ({
  buildDemandCtx: (state: { settings: EngineSettingsState }) =>
    demandCtx(state.settings, [0.01, 0, 0]),
}));

const makeRuntime = () =>
  create(
    fake<LayerCoreDeps>({
      ctx: { device: fakeGpuDevice() },
      pickCode: () => 1,
      requestRender: () => {},
    }),
  );
const assetRow = async () => milkyWayLayer.assets!(await makeRuntime())[0] as AssetWiringRow;
const ROW = await assetRow();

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
  return evaluateAssetDemand(ROW, demandCtx(settingsWith(true), cameraPosMpc), milkyWayVisibility);
}

describe('milkyWay asset row', () => {
  const req = (dust: boolean, renderer: 'v1' | 'v2' = 'v2') =>
    ROW.req({ tier: 'medium', settings: settingsWith(dust, renderer) });

  it('loads when milkyWayDisk becomes visible and not before', () => {
    expect(verdict([0, 0, 0]).demand).toBe(false);
    expect(verdict([0.01, 0, 0]).demand).toBe(true);
  });

  it('starts building just outside the Solar System, ahead of a fast zoom, and not near Earth', () => {
    expect(verdict([3e-7, 0, 0]).demand).toBe(true);
    expect(verdict([4.8e-12, 0, 0]).demand).toBe(false);
  });

  it('with the sprites on it commits at once with nothing built, so their disk does not wait', async () => {
    const row = await assetRow();
    await row.slot.load(req(true, 'v1'));
    expect(row.slot.state().kind).toBe('ready');
    expect(row.slot.current()).toBeNull();
  });

  it('a dust toggle reloads in place and keeps the old model drawing until the new one commits', async () => {
    const row = await assetRow();
    // A fresh outer object each call, stable values inside: the slot's sameRequest reads it as equal.
    expect(req(true)).not.toBe(req(true));
    expect(sameRequest(req(true), req(true))).toBe(true);
    expect(sameRequest(req(true), req(false))).toBe(false);

    const slot = row.slot as unknown as FieldModel['slot'];
    await slot.load(req(true) as GalaxyFieldMixtureInput);
    const first = slot.current();

    const reload = slot.load(req(false) as GalaxyFieldMixtureInput);
    expect(slot.current()).toBe(first);
    await reload;
    // The worker answered the second request with a delta against the first: what the toggle
    // left alone keeps its identity.
    expect(slot.current()?.model.dustHeaderLanes).not.toBe(first?.model.dustHeaderLanes);
    expect(slot.current()?.model.armForcing).toBe(first?.model.armForcing);
  });

  it('switching to the sprites and back loads the field model again', async () => {
    const row = await assetRow();
    const frame = (renderer: 'v1' | 'v2') =>
      evaluateRows(
        fake<EngineState>({
          tier: 'medium',
          settings: settingsWith(true, renderer),
          visibilityEntries: milkyWayVisibility,
          subsystems: { assetQueue: { enqueueMany: () => {}, drop: () => {} } },
        }),
        [row],
      );
    await row.slot.load(req(true));

    frame('v1');
    await vi.waitFor(() => expect(row.slot.current()).toBeNull());
    frame('v2');
    await vi.waitFor(() => expect(row.slot.current()).not.toBeNull());
  });
});
