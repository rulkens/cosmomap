import type { GalaxyStructureCurve } from './GalaxyStructureCurve';

/** A galaxy's curves, whichever source produced them. */
export type GalaxyStructure = {
  readonly curves: readonly GalaxyStructureCurve[];
  /** Inner and outer extent of the curves, in units of the disc's outer radius. */
  readonly rMin: number;
  readonly rMax: number;
  /**
   * Lane sigma gained per unit radius where the source's width is a law of radius: a cloud sprite
   * scattered across its curve takes the lane at its own radius. 0 for a measured width.
   */
  readonly laneSlope: number;
};
