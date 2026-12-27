import type { GalaxySpiralPattern } from './GalaxySpiralPattern';
import type { GalaxyCurve } from './GalaxyCurve';

/** A galaxy structure given as curves traced from an image. */
export type GalaxyTracedSource = {
  readonly kind: 'traced';
  readonly curves: readonly GalaxyCurve[];
  /** Armless, for the consumers that still read a spiral pattern (ISM forcing, DIG, v1). */
  readonly pattern: GalaxySpiralPattern;
};
