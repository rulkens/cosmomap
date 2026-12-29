// @vitest-environment jsdom
/**
 * useSplash — hook integration tests.
 *
 * Every renderHook call wraps in a Redux Provider so that `useAppSelector` and
 * `useAppDispatch` find the store.  The wrapper is built with `createElement`
 * (not JSX) so this stays a `.ts` file — matches the hooks.test.ts convention.
 *
 * `status` is read from the engine Redux slice rather than passed as an
 * argument, so these tests seed the engine slice via `engineStatusChanged`
 * before or during the render.
 *
 * Which visits open with it is `buildInitialUiState.test.ts`'s job.
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { useSplash } from '../../src/hooks/useSplash';
import { createAppStore } from '../../src/store/createAppStore';
import { INITIAL_SETTINGS } from '../../src/state/settings/initialSettings';
import { engineStatusChanged, engineLoadProgressChanged } from '../../src/state/engine/engineSlice';
import { selectSplashVisible, selectSplashDismissedVersion } from '../../src/state/ui/selectors';
import { CURRENT_SPLASH_VERSION } from '../../src/state/ui/splashStorage';
import type { UiState } from '../../src/@types/ui/UiState';

const visibleUi: UiState = {
  paletteOpen: false,
  uiHidden: false,
  debugPanelOpen: false,
  paletteTab: 'highlights',
  splash: { visible: true, dismissedVersion: null },
  aboutOpen: false,
  learnedGestures: { look: false, zoom: false },
};

function renderSplash() {
  const { store } = createAppStore({
    settings: INITIAL_SETTINGS,
    ui: visibleUi,
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(Provider, { store, children });
  return { store, ...renderHook(() => useSplash(), { wrapper }) };
}

describe('useSplash — dispatch on dismiss', () => {
  it('dismiss dispatches dismissSplash — sets visible:false and records version', () => {
    const { store, result } = renderSplash();

    act(() => {
      result.current.dismiss();
    });

    expect(selectSplashVisible(store.getState())).toBe(false);
    expect(selectSplashDismissedVersion(store.getState())).toBe(CURRENT_SPLASH_VERSION);
  });
});

describe('useSplash — blocked state', () => {
  // Gating the CTAs on the catalogs again would strand a slow connection on
  // the splash for minutes: the in-flight download here must not block.
  it('unblocks once the engine is drawing, while downloads are still in flight', () => {
    const { store, result } = renderSplash();
    expect(result.current.blocked).toBe(true);

    act(() => {
      store.dispatch(engineStatusChanged({ kind: 'loading' }));
      store.dispatch(
        engineLoadProgressChanged({ loadedBytes: 1, totalBytes: 2, inFlightCount: 1 }),
      );
    });

    expect(result.current.blocked).toBe(false);
  });
});

describe('useSplash error mapping', () => {
  /** Helper: render useSplash with an explicit engine `status` seeded in the store. */
  function renderWithStatus(statusPayload: Parameters<typeof engineStatusChanged>[0]) {
    const { store } = createAppStore({ settings: INITIAL_SETTINGS, ui: visibleUi });
    store.dispatch(engineStatusChanged(statusPayload));
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(Provider, { store, children });
    return renderHook(() => useSplash(), { wrapper });
  }

  it('returns error.kind=webgpu-init-failed when status.kind=error with a webgpu message', () => {
    const { result } = renderWithStatus({
      kind: 'error',
      message: 'WebGPU: requestAdapter returned null',
    });
    expect(result.current.error).toEqual({
      kind: 'webgpu-init-failed',
      message: 'WebGPU: requestAdapter returned null',
    });
  });

  it('returns error.kind=data-version-mismatch when the engine reports cause=format-version', () => {
    const { result } = renderWithStatus({
      kind: 'error',
      message: 'unsupported version: 8 — please regenerate the .bin via "npm run build-tiers"',
      cause: 'format-version',
    });
    expect(result.current.error).toEqual({
      kind: 'data-version-mismatch',
      message: 'unsupported version: 8 — please regenerate the .bin via "npm run build-tiers"',
    });
  });

  it('returns error.kind=catalog-fetch-failed for non-webgpu engine errors', () => {
    const { result } = renderWithStatus({
      kind: 'error',
      message: 'Failed to fetch sdss.bin',
    });
    expect(result.current.error).toEqual({
      kind: 'catalog-fetch-failed',
      message: 'Failed to fetch sdss.bin',
    });
  });

  it('returns null on the happy path', () => {
    const { store } = createAppStore({ settings: INITIAL_SETTINGS, ui: visibleUi });
    store.dispatch(engineStatusChanged({ kind: 'ready', count: 100 }));
    store.dispatch(engineLoadProgressChanged(null));
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(Provider, { store, children });
    const { result } = renderHook(() => useSplash(), { wrapper });
    expect(result.current.error).toBeNull();
  });
});
