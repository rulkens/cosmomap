import type { Tier } from '../../../../../packages/shared/src/@types/data/Tier';

/** Jittered frames averaged after the view stops; at most the blue-noise mask's 16 slices. */
export const NEBULA_SAMPLE_CAP_BY_TIER: Readonly<Record<Tier, number>> = {
  small: 8,
  medium: 16,
  large: 16,
};
