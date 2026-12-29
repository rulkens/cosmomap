import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';
import type { EngineSettingsState } from '../../@types/settings/EngineSettingsState';
import { setVisibilityActionsFor } from './setVisibilityActionsFor';
import { visibilityAddressOf } from './visibilityAddressOf';
import { visibilitySwitchOf } from './visibilitySwitchOf';

/** The "on" write of every switch of `entries` that is on in `settings`. */
export const switchedOnWrites = (
  settings: EngineSettingsState,
  entries: readonly VisibilityEntry[],
) =>
  entries.flatMap((entry) =>
    setVisibilityActionsFor(visibilityAddressOf(entry), true).filter((write) =>
      visibilitySwitchOf(settings, entry, write.payload.item),
    ),
  );
