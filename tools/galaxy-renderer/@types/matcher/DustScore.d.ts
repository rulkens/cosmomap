import type { DustBandScore } from './DustBandScore';
import type { DustScorePart } from './DustScorePart';

export type DustScore = {
  /**
   * Power mean of the parts, in floors, so the worst one shows. Measured on five references:
   * 0 identical, 1 to 3 two halves of one galaxy, 7 to 26 a phase-randomised copy.
   */
  readonly loss: number;
  /** Each distance in units of its same-truth floor (`DUST_PART_FLOORS`). */
  readonly parts: Partial<Record<DustScorePart, number>>;
  readonly bands: readonly DustBandScore[];
};
