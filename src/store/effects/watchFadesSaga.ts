/**
 * watchFadesSaga — every settings write recomputes every visibility target, and so does the
 * welcome screen closing or reopening, which holds some targets at 0 (`fadeTargetOf`).
 *
 * The engine is reached via getContext so the store layer keeps no engine imports.
 */

import { takeEvery, getContext } from 'typed-redux-saga';
import type { Action } from '@reduxjs/toolkit';

import { settingsRoute } from '../constants';
import { setVisibility } from '../../state/settings/setVisibilityAction';
import { dismissSplash, reopenSplash } from '../../state/ui/uiSlice';
import type { ReconcileEffects } from './ReconcileEffects';

const movesTargets = (a: Action): boolean =>
  a.type.startsWith(`${settingsRoute}/`) || dismissSplash.match(a) || reopenSplash.match(a);

export function* watchFadesSaga() {
  yield* takeEvery(movesTargets, function* (action: Action) {
    const fx = yield* getContext<ReconcileEffects>('reconcile');
    // A cue's duration travels with its write: this sync runs inside the cue's `dispatch`,
    // so it is the one that starts the ramp, and nothing after it may restart it.
    if (setVisibility.match(action)) fx.syncFades({ overMs: action.payload.overMs });
    else fx.syncFades();
  });
}
