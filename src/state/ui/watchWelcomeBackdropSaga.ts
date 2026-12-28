import { call, put, select, take } from 'typed-redux-saga';

import { APP_VISIBILITY_REGISTRY } from '../../compositions/appVisibility';
import { sagaContextRegistered } from '../../store/sagaContextRegistered';
import { setVisibilityActionsFor } from '../../utils/visibility/setVisibilityActionsFor';
import { visibilityAddressOf } from '../../utils/visibility/visibilityAddressOf';
import { visibilitySwitchOf } from '../../utils/visibility/visibilitySwitchOf';
import { setVisibility } from '../settings/setVisibilityAction';
import { selectSettings } from '../settings/selectSettings';
import { selectSplashVisible } from './selectors';
import { dismissSplash, reopenSplash } from './uiSlice';
import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';
import type { EngineSettingsState } from '../../@types/settings/EngineSettingsState';

const BACKDROP_HIDDEN: readonly VisibilityEntry[] = APP_VISIBILITY_REGISTRY.filter(
  (e) => 'label' in e || e.key === 'cosmicStructure' || e.key === 'milkyWayStructure',
);

/** The "on" writes of every backdrop switch that is on now. */
const switchedOn = (settings: EngineSettingsState) =>
  BACKDROP_HIDDEN.flatMap((entry) =>
    setVisibilityActionsFor(visibilityAddressOf(entry), true).filter((write) =>
      visibilitySwitchOf(settings, entry, write.payload.item),
    ),
  );

/**
 * No names or structure rings behind the welcome screen: it switches
 * them off through the ordinary visibility switches while the screen is up, and switches back on
 * exactly those it turned off, so a viewer's own "off" stays off.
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
    const held = switchedOn(yield* select(selectSettings));
    for (const { payload } of held) yield* put(setVisibility({ ...payload, on: false, overMs: 0 }));
    yield* take(dismissSplash);
    for (const write of held) yield* put(write);
  }
}
