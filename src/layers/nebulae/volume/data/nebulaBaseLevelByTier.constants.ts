import type { Tier } from '../../../../../packages/shared/src/@types/data/Tier';

// The pyramid's finest whole level; the bake builds 2 and 3, and level 0 only streams in the
// detail region. Medium and large share 2, so a switch between them reloads nothing.
export const NEBULA_BASE_LEVEL_BY_TIER = {
  small: 3,
  medium: 2,
  large: 2,
} as const satisfies Record<Tier, 2 | 3>;
