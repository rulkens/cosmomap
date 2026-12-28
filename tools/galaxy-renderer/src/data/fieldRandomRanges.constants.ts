import type { GalaxyParamKey } from './paramSpec';

/**
 * The ranges origin/main's Randomize draws from, as [key, min, max, step] in its draw order.
 * Frozen with Field: the sliders' `PARAM_SPEC` has since moved to measured spreads.
 */
export const FIELD_RANDOM_RANGES: readonly (readonly [GalaxyParamKey, number, number, number])[] = [
  ['bulgeSize', 0.2, 2, 0.05],
  ['bulgeFalloff', 0, 1, 0.02],
  ['diskThickness', 0.3, 1.8, 0.05],
  ['irregularity', 0, 1, 0.02],
  ['armCount', 1, 8, 1],
  ['armWinding', 0, 1, 0.02],
  ['armWidth', 0.4, 2, 0.05],
  ['armStrength', 0, 1.5, 0.05],
  ['subArms', 0, 1, 0.02],
  ['armFalloff', 0, 1, 0.02],
  ['armEdgeVar', 0, 1, 0.02],
  ['armClump', 0, 1, 0.02],
  ['armWave', 0, 1, 0.02],
  ['barStrength', 0.4, 1.6, 0.05],
  ['spriteDust', 0, 0.7, 0.05],
  ['dustNoise', 0, 1, 0.02],
  ['dustNoiseScale', 0.3, 3, 0.05],
  ['youngStars', 0, 1, 0.02],
  ['metallicity', 0, 1, 0.02],
  ['warpStrength', 0, 0.3, 0.01],
  ['warpTwist', 0, 6.28, 0.05],
  ['globularCount', 0, 100, 5],
  ['globularSize', 0.3, 2, 0.02],
  ['globularBright', 0.1, 1.5, 0.02],
];
