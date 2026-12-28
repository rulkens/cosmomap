import type { ScopedVisibilityAddress } from '../../@types/animation/ScopedVisibilityAddress';
import type { ShowKey } from '../../@types/animation/ShowKey';
import { APP_VISIBILITY_REGISTRY } from '../../compositions/appVisibility';
import { visibilityEntryOf } from './visibilityEntryOf';

/** Every item of a per-item show entry. A cue hides these, not the bare key, when later cues
 * reveal one item at a time: the bare key would switch the section, and a reveal would bring
 * every item back. */
export function itemAddressesOf(key: ShowKey): readonly ScopedVisibilityAddress[] {
  const { items = [] } = visibilityEntryOf(APP_VISIBILITY_REGISTRY, key);
  return items.map((item) => `${key}:${item}` as ScopedVisibilityAddress);
}
