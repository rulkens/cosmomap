/**
 * connectEngineBridge — reaction-table tests. Every case drives the real
 * `createGalaxyStore` reducer graph (so RTK's own reference-identity
 * guarantees do the diffing, not a mock) against a fake `GalaxyEngineHandle`
 * of typed `vi.fn`s. The bridge has no debounce or timer machinery left, so
 * every assertion is a plain synchronous check after a dispatch — no fake
 * timers required.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { connectEngineBridge } from '../../../../../tools/galaxy-renderer/src/state/engineBridge';
import {
  createGalaxyStore,
  type AppStore,
} from '../../../../../tools/galaxy-renderer/src/state/createStore';
import {
  documentOpened,
  fieldTuningPatched,
  galaxyParamsApplied,
  lookModelSet,
  lookPatched,
} from '../../../../../tools/galaxy-renderer/src/state/slices/documentSlice';
import { viewPatched } from '../../../../../tools/galaxy-renderer/src/state/slices/viewSlice';
import {
  comparePanelToggled,
  fitFinished,
  fitStarted,
  viewRequested,
} from '../../../../../tools/galaxy-renderer/src/state/slices/compareSlice';
import { extrasToggled } from '../../../../../tools/galaxy-renderer/src/state/slices/extrasSlice';
import { autoRotateSet } from '../../../../../tools/galaxy-renderer/src/state/slices/uiSlice';
import { renderForEngine } from '../../../../../tools/galaxy-renderer/src/state/document/renderForEngine';
import { DEFAULT_EXTRAS_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultExtrasState';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';
import { mulberry32 } from '../../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyEngineHandle } from '../../../../../tools/galaxy-renderer/@types/engine/GalaxyEngineHandle';

type EngineMocks = {
  readonly setParams: ReturnType<typeof vi.fn<GalaxyEngineHandle['setParams']>>;
  readonly setRender: ReturnType<typeof vi.fn<GalaxyEngineHandle['setRender']>>;
  readonly setFieldTuning: ReturnType<typeof vi.fn<GalaxyEngineHandle['setFieldTuning']>>;
  readonly setView: ReturnType<typeof vi.fn<GalaxyEngineHandle['setView']>>;
  readonly setAutoRotate: ReturnType<typeof vi.fn<GalaxyEngineHandle['setAutoRotate']>>;
  readonly setInsets: ReturnType<typeof vi.fn<GalaxyEngineHandle['setInsets']>>;
  readonly setExtras: ReturnType<typeof vi.fn<GalaxyEngineHandle['setExtras']>>;
};

function makeFakeEngine(): { engine: GalaxyEngineHandle; mocks: EngineMocks } {
  const mocks: EngineMocks = {
    setParams: vi.fn<GalaxyEngineHandle['setParams']>().mockResolvedValue(undefined),
    setRender: vi.fn<GalaxyEngineHandle['setRender']>(),
    setFieldTuning: vi.fn<GalaxyEngineHandle['setFieldTuning']>(),
    setView: vi.fn<GalaxyEngineHandle['setView']>(),
    setAutoRotate: vi.fn<GalaxyEngineHandle['setAutoRotate']>(),
    setInsets: vi.fn<GalaxyEngineHandle['setInsets']>(),
    setExtras: vi.fn<GalaxyEngineHandle['setExtras']>().mockResolvedValue(undefined),
  };
  const engine: GalaxyEngineHandle = {
    ...mocks,
    step: vi.fn<GalaxyEngineHandle['step']>(),
    sample: vi
      .fn<GalaxyEngineHandle['sample']>()
      .mockResolvedValue({ mean: 0, max: 0, litPct: 0, stars: 0 }),
    grab: vi
      .fn<GalaxyEngineHandle['grab']>()
      .mockResolvedValue({ S: 0, data: new Uint8ClampedArray() }),
    getCamera: vi.fn<GalaxyEngineHandle['getCamera']>().mockReturnValue({ az: 0, el: 0, dist: 1 }),
    getViewProj: vi.fn(() => null),
    setMapPreview: vi.fn(),
    setDocument: vi.fn(),
    dispose: vi.fn<GalaxyEngineHandle['dispose']>(),
  };
  return { engine, mocks };
}

describe('connectEngineBridge', () => {
  let store: AppStore;

  beforeEach(() => {
    store = createGalaxyStore();
    store.dispatch(documentOpened({ version: 6, galaxy: barredGalaxy, look: DEFAULT_GALAXY_LOOK }));
  });

  const arm = (armCount: number) =>
    galaxyParamsApplied({ patch: { shared: { armCount } }, step: `arm#${armCount}` });

  it('view changes call setRender immediately and never setParams', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);

    store.dispatch(viewPatched({ exposure: 1.5 }));

    expect(mocks.setRender).toHaveBeenCalledTimes(2); // initial sync + this change
    expect(mocks.setRender).toHaveBeenLastCalledWith({
      ...renderForEngine(store.getState()),
      exposure: 1.5,
    });
    expect(mocks.setParams).toHaveBeenCalledTimes(1); // initial sync only

    disconnect();
  });

  it('view intent fires setView once per nonce', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    mocks.setView.mockClear(); // the boot framing
    const pose = { az: 0.6, el: 0.3, dist: 4 };

    store.dispatch(viewRequested(pose));
    expect(mocks.setView).toHaveBeenCalledTimes(1);
    expect(mocks.setView).toHaveBeenLastCalledWith(pose);

    // Unrelated dispatch must not re-fire setView.
    store.dispatch(autoRotateSet(false));
    expect(mocks.setView).toHaveBeenCalledTimes(1);

    // Same pose, but a fresh request (nonce bump) fires again.
    store.dispatch(viewRequested(pose));
    expect(mocks.setView).toHaveBeenCalledTimes(2);
    expect(mocks.setView).toHaveBeenLastCalledWith(pose);

    disconnect();
  });

  it('extras enable → immediate setExtras; disable → setExtras([])', () => {
    const { engine, mocks } = makeFakeEngine();
    const rng = mulberry32(7);
    const disconnect = connectEngineBridge(store, engine, { rng });

    store.dispatch(extrasToggled(true));
    expect(mocks.setExtras).toHaveBeenCalledTimes(1);
    expect(mocks.setExtras.mock.calls[0]![0]).toHaveLength(DEFAULT_EXTRAS_STATE.count);

    store.dispatch(extrasToggled(false));
    expect(mocks.setExtras).toHaveBeenCalledTimes(2);
    expect(mocks.setExtras).toHaveBeenLastCalledWith([]);

    disconnect();
  });

  it('params changes during compare.fitting still forward to the engine', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    expect(mocks.setParams).toHaveBeenCalledTimes(1); // initial sync only

    store.dispatch(fitStarted());
    store.dispatch(arm(5));
    store.dispatch(fitFinished());
    store.dispatch(arm(6));
    expect(mocks.setParams).toHaveBeenCalledTimes(3);
    expect(mocks.setParams.mock.lastCall![0].shared.armCount).toBe(6);

    disconnect();
  });

  it('a Map-only edit does not regenerate the sprites', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    store.dispatch(lookPatched({ map: { ...DEFAULT_GALAXY_LOOK.map, dustDetail: 0.2 } }));
    store.dispatch(lookModelSet('field'));
    expect(mocks.setParams).toHaveBeenCalledTimes(1);
    disconnect();
  });

  it('a tuning edit reaches setFieldTuning; a view edit does not', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    const { disc } = DEFAULT_GALAXY_LOOK.field.tuning;

    store.dispatch(fieldTuningPatched({ disc: { ...disc, enabled: false } }));
    expect(mocks.setFieldTuning).toHaveBeenCalledTimes(2);
    expect(mocks.setFieldTuning.mock.lastCall![0].disc).toEqual({ ...disc, enabled: false });

    store.dispatch(viewPatched({ exposure: 1.5 }));
    expect(mocks.setFieldTuning).toHaveBeenCalledTimes(2);

    disconnect();
  });

  it('dust off places no clouds, and the document keeps the count', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    const { dust } = DEFAULT_GALAXY_LOOK.field.tuning;

    store.dispatch(fieldTuningPatched({ dust: { ...dust, enabled: false } }));

    expect(mocks.setFieldTuning.mock.lastCall![0].dust!.cloud.count).toBe(0);
    expect(store.getState().document.look.field.tuning.dust.cloud.count).toBe(dust.cloud.count);

    disconnect();
  });

  it('the sprite dust pill zeroes the sprite count for the engine alone', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    const { sprites } = DEFAULT_GALAXY_LOOK;
    expect(mocks.setParams.mock.lastCall![0].legacy!.spriteDust).toBe(0); // off in a new document

    store.dispatch(lookPatched({ sprites: { ...sprites, dustEnabled: true } }));
    expect(mocks.setParams.mock.lastCall![0].legacy!.spriteDust).toBe(sprites.legacy.spriteDust);

    disconnect();
  });

  it('disconnect silences everything', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    disconnect();

    store.dispatch(arm(2));
    store.dispatch(viewPatched({ exposure: 2 }));
    store.dispatch(autoRotateSet(false));
    store.dispatch(comparePanelToggled());
    store.dispatch(extrasToggled(true));

    expect(mocks.setParams).toHaveBeenCalledTimes(1); // initial sync only
    expect(mocks.setRender).toHaveBeenCalledTimes(1);
    expect(mocks.setAutoRotate).toHaveBeenCalledTimes(1);
    expect(mocks.setInsets).toHaveBeenCalledTimes(1);
    expect(mocks.setExtras).toHaveBeenCalledTimes(0);
  });

  it('frames an opened galaxy by its radius, keeping the angle', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine);
    const open = (radiusKpc: number) =>
      store.dispatch(
        documentOpened({
          version: 6,
          galaxy: { ...barredGalaxy, radiusKpc },
          look: DEFAULT_GALAXY_LOOK,
        }),
      );
    const framed = () => mocks.setView.mock.lastCall![0];

    open(10);
    const small = framed().dist!;
    open(20);

    expect(framed().dist!).toBeCloseTo(2 * small);
    expect(framed()).toMatchObject({ target: [0, 0, 0] });
    expect(framed()).not.toHaveProperty('az');
    disconnect();
  });

  it('leaves a link its own pose at boot', () => {
    const { engine, mocks } = makeFakeEngine();
    const disconnect = connectEngineBridge(store, engine, { linkedView: true });

    expect(mocks.setView).not.toHaveBeenCalled();
    disconnect();
  });
});
