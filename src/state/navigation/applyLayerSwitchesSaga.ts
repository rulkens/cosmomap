/**
 * applyLayerSwitchesSaga — puts a link's `layers` switches, in order. Shared by
 * `applyLinkSettingsSaga` and an exhibit body, which re-lands them over its own settings.
 */
import { put } from 'typed-redux-saga';

import { setVisibilityActionsFor } from '../../utils/visibility/setVisibilityActionsFor';
import type { LayerSwitch } from '../../@types/url/LayerSwitch';

export function* applyLayerSwitchesSaga(layers: readonly LayerSwitch[]) {
  // `overMs: 0` snaps, as a link's orientation does.
  for (const { address, on } of layers) {
    for (const action of setVisibilityActionsFor(address, on, 0)) yield* put(action);
  }
}
