import type { GalaxyDustGuide } from '../../dustGen/@types/GalaxyDustGuide';

/** One column's source: what the refiner's inputs are computed from. */
export type DustNetSpec = {
  /** Spans `rMin`..`rMax` in disc units. */
  readonly guide: Pick<GalaxyDustGuide, 'az' | 'rings' | 'column'>;
  readonly rMin: number;
  readonly rMax: number;
  readonly seed: number;
  readonly radiusKpc: number; // of the guide's outer radius
  readonly gridMin: number; // the ISM grid's radii, the galaxy's units
  readonly gridMax: number;
  readonly outerRadius: number; // the galaxy's disc, the unit of the guide's radii
};
