/**
 * createGalaxyStore — a FACTORY that builds a fresh Redux store per call,
 * for the same isolation reason as the main app's `src/store/createAppStore`:
 * a shared module-singleton would leak one test/Viewport run's params into
 * the next.
 *
 * `AppStore`/`AppDispatch` are DERIVED from the reducer map (never hand-typed
 * against `AppState`), so they can't drift from what's actually combined
 * below; the `_rootStateMatchesAppState` trip-wire a few lines down catches
 * the opposite drift.
 */

import { combineReducers, configureStore } from '@reduxjs/toolkit';

import viewReducer from './slices/viewSlice';
import debugReducer from './slices/debugSlice';
import compareReducer from './slices/compareSlice';
import extrasReducer from './slices/extrasSlice';
import structureReducer from './slices/structureSlice';
import uiReducer from './slices/uiSlice';
import documentReducer from './slices/documentSlice';
import type { AppState } from '../../@types/state/AppState';

const rootReducer = combineReducers({
  document: documentReducer,
  view: viewReducer,
  debug: debugReducer,
  compare: compareReducer,
  extras: extrasReducer,
  ui: uiReducer,
  structure: structureReducer,
});

// Compile-time trip-wire: the reducer map's combined state and `AppState`
// must be mutually assignable. A field added to one without the other
// breaks the build right here, instead of surfacing as a silent `any` at
// some distant call site.
type _AssertRootStateMatchesAppState =
  ReturnType<typeof rootReducer> extends AppState
    ? AppState extends ReturnType<typeof rootReducer>
      ? true
      : never
    : never;
const _rootStateMatchesAppState: _AssertRootStateMatchesAppState = true;
void _rootStateMatchesAppState;

export function createGalaxyStore(preloaded?: Partial<AppState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState: preloaded,
  });
}

export type AppStore = ReturnType<typeof createGalaxyStore>;
export type AppDispatch = AppStore['dispatch'];
