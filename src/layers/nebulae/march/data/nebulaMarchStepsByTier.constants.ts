import type { Tier } from '../../../../../packages/shared/src/@types/data/Tier';

/** March steps per ray. */
export const NEBULA_MARCH_STEPS_BY_TIER: Readonly<Record<Tier, number>> = {
  small: 64,
  medium: 128,
  large: 192,
};
