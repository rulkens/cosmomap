/**
 * uiSlice — unit tests for the inline-Immer RTK ui slice.
 *
 * Toggle actions are exercised twice to confirm they produce the correct flip
 * in both directions. The splash arms are covered end-to-end by useSplash.
 */

import { describe, it, expect } from 'vitest';

import reducer, {
  toggleUiHidden,
  toggleDebugPanelOpen,
  setAboutOpen,
  dismissSplash,
} from '../../../src/state/ui/uiSlice';
import { selectUiStackHidden } from '../../../src/state/ui/selectors';
import { createTestStore } from '../../support/createTestStore';
import type { UiState } from '../../../src/@types/ui/UiState';

const base = (): UiState => ({
  paletteOpen: false,
  uiHidden: false,
  debugPanelOpen: false,
  paletteTab: 'highlights',
  splash: {
    visible: false,
    dismissedVersion: null,
  },
  aboutOpen: false,
  learnedGestures: { look: false, zoom: false },
});

describe('uiSlice — ui visibility', () => {
  it('toggleUiHidden flips uiHidden false→true→false', () => {
    const after1 = reducer(base(), toggleUiHidden());
    expect(after1.uiHidden).toBe(true);

    const after2 = reducer(after1, toggleUiHidden());
    expect(after2.uiHidden).toBe(false);
  });
});

describe('uiSlice — debug panel', () => {
  it('toggleDebugPanelOpen flips debugPanelOpen false→true→false', () => {
    const after1 = reducer(base(), toggleDebugPanelOpen());
    expect(after1.debugPanelOpen).toBe(true);

    const after2 = reducer(after1, toggleDebugPanelOpen());
    expect(after2.debugPanelOpen).toBe(false);
  });
});

describe('uiSlice — about', () => {
  it('opening About hides the stack and leaves the splash alone', () => {
    const { store } = createTestStore();
    store.dispatch(dismissSplash(1));
    const before = store.getState().ui.splash;
    expect(selectUiStackHidden(store.getState())).toBe(false);

    store.dispatch(setAboutOpen(true));

    expect(selectUiStackHidden(store.getState())).toBe(true);
    expect(store.getState().ui.splash).toEqual(before);
  });
});
