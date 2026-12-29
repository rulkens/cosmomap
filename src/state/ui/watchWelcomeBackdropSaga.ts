import { call, put, select, take } from 'typed-redux-saga';

import { SLOW_SPIN_RATE } from '../../data/camera/slowSpinRate.constants';
import { WELCOME_BACKDROP_ENTRIES } from '../../data/visibility/welcomeBackdropEntries.constants';
import { sagaContextRegistered } from '../../store/sagaContextRegistered';
import { isCoarsePointer } from '../../utils/browser/isCoarsePointer';
import { prefersReducedMotion } from '../../utils/browser/prefersReducedMotion';
import { switchedOnWrites } from '../../utils/visibility/switchedOnWrites';
import { setAutoRotate } from '../camera/cameraIntentSlice';
import { setVisibility } from '../settings/setVisibilityAction';
import { selectSettings } from '../settings/selectSettings';
import { selectSplashVisible } from './selectors';
import { dismissSplash, reopenSplash } from './uiSlice';
import type { RootState } from '../../store/types';

/**
 * The scene behind the welcome screen: no names or structure rings, and Earth turning slowly.
 * The names and rings go off through the ordinary visibility switches, and only those it turned
 * off come back on, so a viewer's own "off" stays off. No turning on a touch device, where
 * redrawing Earth every frame is too heavy, nor with reduced motion.
 */
export function* watchWelcomeBackdropSaga() {
  // A settings write before this reaches `watchFadesSaga` with no `reconcile` in its context,
  // and that throw cancels every saga.
  yield* take(sagaContextRegistered);
  // One microtask, so the link's `layers` switches, which the arrival lands synchronously off
  // the same signal, are in before we read which switches are on.
  yield* call(() => Promise.resolve());
  for (;;) {
    if (!(yield* select(selectSplashVisible))) yield* take(reopenSplash);
    const held = switchedOnWrites(yield* select(selectSettings), WELCOME_BACKDROP_ENTRIES);
    for (const { payload } of held) yield* put(setVisibility({ ...payload, on: false, overMs: 0 }));
    const earlierSpin = yield* select((s: RootState) => s.camera.intent.autoRotate);
    if (!isCoarsePointer() && !prefersReducedMotion()) {
      yield* put(setAutoRotate({ active: true, rate: SLOW_SPIN_RATE }));
    }
    yield* take(dismissSplash);
    yield* put(setAutoRotate(earlierSpin));
    for (const write of held) yield* put(write);
  }
}
