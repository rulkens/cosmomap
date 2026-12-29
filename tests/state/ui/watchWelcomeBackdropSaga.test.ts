import { describe, expect, it, vi } from 'vitest';
import { eventChannel } from 'redux-saga';

// The test owns the address bar: `navigate` stands in for a hand-edited hash.
let navigate = (_body: string) => {};
vi.mock('../../../src/services/url/createHashChangeChannel', () => ({
  createHashChangeChannel: () =>
    eventChannel<string>((emit) => {
      navigate = emit;
      return () => {};
    }),
}));

import { SLOW_SPIN_RATE } from '../../../src/data/camera/slowSpinRate.constants';
import { createAppStore } from '../../../src/store/createAppStore';
import { setVisibility } from '../../../src/state/settings/setVisibilityAction';
import { dismissSplash, reopenSplash } from '../../../src/state/ui/uiSlice';
import { buildInitialUiState } from '../../../src/state/ui/buildInitialUiState';
import { exitTakeover } from '../../../src/state/takeover/takeoverActions';
import { startTour } from '../../../src/state/tour/tourActions';
import { NOOP_RECONCILE, NOOP_SAGA_CONTEXT } from '../../support/createTestStore';

/** A store whose splash starts `visible`, its saga context not yet registered. */
function makeStore(visible: boolean) {
  const ui = buildInitialUiState();
  const handle = createAppStore({ ui: { ...ui, splash: { ...ui.splash, visible } } });
  const syncFades = vi.fn<() => void>();
  const register = async () => {
    handle.setSagaContext({
      ...NOOP_SAGA_CONTEXT,
      reconcile: { ...NOOP_RECONCILE, syncFades },
      // A live camera: an exhibit link waits for one.
      cameraRuntime: () => ({
        from: { target: [0, 0, 0], yaw: 0, pitch: 0, distance: 1 },
        fovYRad: 0.8,
        aspect: 1,
        upBasisQuat: [0, 0, 0, 1],
      }),
    });
    await Promise.resolve();
  };
  const switches = () => {
    const { starCatalogs, cosmicStructures, milkyWayStructures } = handle.store.getState().settings;
    return {
      starNames: starCatalogs.items.famousStar.labelEnabled,
      rings: cosmicStructures.enabled,
      ownRings: milkyWayStructures.enabled,
    };
  };
  return { ...handle, register, switches, syncFades };
}

const ownRingsOff = setVisibility({ cluster: 'milkyWayStructures', field: 'enabled', on: false });

describe('watchWelcomeBackdropSaga', () => {
  // A settings write before the context cancels every saga: dead tour button, stuck clock.
  it('writes nothing until the saga context exists, and the sagas survive an early reopen', async () => {
    const { store, register, switches, syncFades } = makeStore(false);
    store.dispatch(reopenSplash());
    expect(switches().rings).toBe(true);
    await register();
    expect(switches()).toMatchObject({ starNames: false, rings: false });
    expect(syncFades).toHaveBeenCalled();
    store.dispatch(dismissSplash(1));
    expect(switches()).toMatchObject({ starNames: true, rings: true });
  });

  it("brings back what it hid and leaves the viewer's own off switch off", async () => {
    const { store, register, switches } = makeStore(true);
    const registered = register();
    // Right after registration and before the saga looks, as a link's `layers` lands.
    store.dispatch(ownRingsOff);
    await registered;
    expect(switches().rings).toBe(false);
    store.dispatch(dismissSplash(1));
    expect(switches()).toEqual({ starNames: true, rings: true, ownRings: false });
  });

  it('turns the view while the screen is up, then puts the earlier spin back', async () => {
    const { store, register } = makeStore(true);
    const spin = () => store.getState().camera.intent.autoRotate;
    const earlier = spin();
    await register();
    expect(spin()).toEqual({ active: true, rate: SLOW_SPIN_RATE });
    store.dispatch(dismissSplash(1));
    expect(spin()).toEqual(earlier);
  });

  it('restores before a tour takes its snapshot, so names are back when the tour ends', async () => {
    const { store, register, switches } = makeStore(true);
    await register();
    store.dispatch(dismissSplash(1));
    store.dispatch(startTour('grandTour'));
    store.dispatch(exitTakeover());
    await vi.waitFor(() => expect(store.getState().takeover.active).toBeNull());
    expect(switches()).toEqual({ starNames: true, rings: true, ownRings: true });
  });

  it.each(['tour=grandTour', 'exhibit=observableUniverse'])(
    'closes the screen before #%s takes its snapshot, so names are back afterwards',
    async (body) => {
      const { store, register, switches } = makeStore(true);
      await register();
      navigate(body);
      await vi.waitFor(() => expect(store.getState().takeover.active).not.toBeNull());
      expect(store.getState().ui.splash.visible).toBe(false);
      store.dispatch(exitTakeover());
      await vi.waitFor(() => expect(store.getState().takeover.active).toBeNull());
      expect(switches()).toEqual({ starNames: true, rings: true, ownRings: true });
    },
  );
});
