import type { GalaxyFieldArmRecord } from './GalaxyFieldArmRecord';

/**
 * GalaxySpiralPattern: what describes a galaxy's arms parametrically. Input of
 * the spiral structure producer and of v1's arm table. Radii are model units.
 */
export type GalaxySpiralPattern = {
  /** Number of arms the generator drew, `gen.armTable`'s live prefix (max 8). */
  readonly numArms: number;
  /** Radius below which every arm is flat/absent: `armStarSample`'s smooth-start floor. */
  readonly armStartRadius: number;
  /** Radial span over which an arm's brightness ramps up from `armStartRadius`. */
  readonly armInnerRampW: number;
  /** Radius past which an arm's brightness begins its outer fade toward its own `fadeRadius`. */
  readonly armFullRadius: number;
  /** Perpendicular/angular scatter factor shared by every arm's cross-section. */
  readonly armWidthFactor: number;
  /** High-frequency wave-modulation amount added to every arm's ridge angle. */
  readonly waveAmount: number;
  /** Along-arm clump/gap modulation amount; 0 disables both `clumpMod` and the gap-survival term. */
  readonly clumpAmount: number;
  /** Per-arm phase/pitch/weight/meander/clump/wave records, always `numArms` long; zeroed for a category that draws no arms. */
  readonly arms: readonly GalaxyFieldArmRecord[];
};
