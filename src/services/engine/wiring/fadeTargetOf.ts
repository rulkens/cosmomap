import type { VisibilityEntry } from '../../../@types/engine/layer/VisibilityEntry';
import type { EngineState } from '../../../@types/engine/state/EngineState';
import { isHiddenBehindWelcome } from '../../../utils/visibility/isHiddenBehindWelcome';
import { visibilityTargetOf } from '../../../utils/visibility/visibilityTargetOf';

/**
 * Where one identity's fade should head right now: what its switches say, except that the
 * welcome screen holds some entries at 0 while it is up.
 */
export function fadeTargetOf(
  state: Pick<EngineState, 'settings' | 'ui' | 'visibilityEntries' | 'visibilityGates'>,
  entry: VisibilityEntry,
  item: string | undefined,
): 0 | 1 {
  if (state.ui.splash.visible && isHiddenBehindWelcome(entry)) return 0;
  const { settings, visibilityEntries, visibilityGates } = state;
  return visibilityTargetOf(settings, visibilityEntries, entry, item, visibilityGates);
}
