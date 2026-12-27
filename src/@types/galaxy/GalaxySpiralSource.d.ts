import type { GalaxySpiralPattern } from './GalaxySpiralPattern';

/** A galaxy structure given as spiral parameters. */
export type GalaxySpiralSource = {
  readonly kind: 'spiral';
  readonly pattern: GalaxySpiralPattern;
};
