/**
 * Registers every fade identity at its boot target, so frame 1 draws what the switches and
 * the committed slots say: a disabled thing never flashes in, an ungated enabled one never
 * fades up from 0, and a gated one waits at 0 for its slot.
 */

import type { EngineState } from '../../../@types/engine/state/EngineState';
import { fadeIdentitiesOf } from '../../../utils/visibility/fadeIdentitiesOf';
import { fadeTargetOf } from './fadeTargetOf';

export function seedVisibilityFades(
  state: Pick<
    EngineState,
    'settings' | 'ui' | 'subsystems' | 'visibilityEntries' | 'visibilityGates'
  >,
): void {
  for (const entry of state.visibilityEntries) {
    for (const id of fadeIdentitiesOf(entry)) {
      state.subsystems.fades.register(id, fadeTargetOf(state, entry, id.item));
    }
  }
}
