/**
 * selectLayerSwitchRows — the remote's Layers sheet as data: one switch per row of
 * `APP_SECTION_ROWS`, reading and writing its whole show entry as a tour cue on that key
 * does. No memo: only the remote receiver reads it, once per status and per command.
 */
import { APP_VISIBILITY_REGISTRY } from '../../compositions/appVisibility';
import { visibilitySwitchOf } from '../../utils/visibility/visibilitySwitchOf';
import { setVisibilityActionsFor } from '../../utils/visibility/setVisibilityActionsFor';
import { visibilityEntryOf } from '../../utils/visibility/visibilityEntryOf';
import type { LayerRow } from '../../@types/engine/layer/LayerRow';
import type { ToggleRow } from '../../@types/settings/ToggleRow';
import type { RootState } from '../../store/types';

export function selectLayerSwitchRows(
  { settings }: RootState,
  rows: readonly LayerRow[],
): readonly ToggleRow[] {
  return rows.map(({ toggle, title }) => ({
    id: toggle,
    label: title,
    enabled: visibilitySwitchOf(settings, visibilityEntryOf(APP_VISIBILITY_REGISTRY, toggle)),
    set: (on: boolean) => setVisibilityActionsFor(toggle, on),
  }));
}
