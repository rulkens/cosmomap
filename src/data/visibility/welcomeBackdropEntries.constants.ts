import { APP_VISIBILITY_REGISTRY } from '../../compositions/appVisibility';
import type { VisibilityEntry } from '../../@types/engine/layer/VisibilityEntry';

/** What stays hidden behind the welcome screen: every name, and the structure rings. */
export const WELCOME_BACKDROP_ENTRIES: readonly VisibilityEntry[] = APP_VISIBILITY_REGISTRY.filter(
  (e) => 'label' in e || e.key === 'cosmicStructure' || e.key === 'milkyWayStructure',
);
