import type { GalaxyCurve } from './GalaxyCurve';

/** An arm, spur, filament or bar lane of a Galaxy. */
export type GalaxyArmCurve = Omit<GalaxyCurve, 'parent'> & {
  /** Pairs it with the same curve in `maps.curves`. */
  readonly id: string;
  /** The `id` of the curve a spur leaves (its node 0 lies on it), or null. */
  readonly parent: string | null;
  /** On a copied or added arm: the id in `maps.curves` whose arm strength it takes. */
  readonly look: string | null;
};
