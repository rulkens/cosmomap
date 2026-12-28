import type { GalaxyCurve } from '../../../../../@types/galaxy/GalaxyCurve';
import type { GalaxyCurveNode } from '../../../../../@types/galaxy/GalaxyCurveNode';
import type { GalaxyRings } from './GalaxyRings';

/** All a generated light depends on: two equal requests give the same maps. */
export type DrawnArmsRequest = {
  readonly arms: readonly {
    readonly id: string; // seeds the arm's wander, so no other edit moves it
    readonly kind: GalaxyCurve['kind'];
    readonly nodes: readonly Pick<GalaxyCurveNode, 'angle' | 'radius' | 'width' | 'contrast'>[];
  }[];
  readonly galaxy: string; // its id: maps of another galaxy are never shown for this one
  readonly radiusKpc: number;
  readonly seed: number;
  /** The node contrast of an ordinary arm, which depends on where the arms came from. */
  readonly usualContrast: number;
  /** Measured amounts by radius the painted maps must keep, or null to take the painter's. */
  readonly rings: GalaxyRings | null;
  /** The galaxy's measured `disc.armOld`, or null. */
  readonly armOld: number | null;
  /** `length` is the half length, `ratio` its width over that. */
  readonly bar: { readonly angle: number; readonly length: number; readonly ratio: number } | null;
};
