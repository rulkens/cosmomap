import type { DustScorePart } from '../../../@types/matcher/DustScorePart';

/** Disc outer radius on the work grid; band sigmas below are pixels of this grid. */
export const DUST_WORK_RADIUS = 450;
export const DUST_WORK_SIZE = 820;
export const DUST_ANNULUS = [0.2, 0.85] as const;
/** Difference-of-Gaussian edges: the six bands span 0.16% to 5% of the disc radius. */
export const DUST_BAND_SIGMAS = [0.7, 1.4, 2.8, 5.6, 11.2, 22.4, 44.8] as const;
export const DUST_BAND_COUNT = 6;
export const DUST_WEDGE_COUNT = 12;

/** A band whose variance is more than this much pixel noise is not scored. */
export const DUST_MAX_NOISE_SHARE = 0.25;
/** A fine band under this share of the next one's contrast is below the source's resolution. */
export const DUST_RESOLUTION_DROP = 0.5;

/**
 * Each part's distance between two versions of one truth (half against half, shifted crop,
 * noise realisations; for correlation noise and a 0.15% shift). Median over glow, sim and
 * ngc3783; M51 was held out. Re-measure after any change to a part.
 */
export const DUST_PART_FLOORS: Record<DustScorePart, number> = {
  contrast: 0.0217,
  correlation: 0.0627,
  pdf: 0.0179,
  coherence: 0.00824,
  radial: 0.118,
  arm: 0.119,
};

/**
 * Exponent of the loss's power mean. Parts are weighted equally: those kept each separate a
 * degradation no other part does, and a high power keeps the one that sees it audible.
 */
export const DUST_LOSS_POWER = 4;
