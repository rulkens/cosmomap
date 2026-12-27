import type { GalaxyCurve } from '../../../../../@types/galaxy/GalaxyCurve';
import type { GalaxyDustGuideFile } from './GalaxyDustGuideFile';

/** One measured galaxy as tools/galaxy-dust writes it; plain JSON, so it travels in a tuning. */
export type GalaxyDustMeasured = {
  /** `guide.u8`, one number per cell. */
  readonly bytes: readonly number[];
  /** `guide.json`. */
  readonly file: GalaxyDustGuideFile;
  /** `trace.json`'s curves, in the guide's radius unit. */
  readonly curves: readonly GalaxyCurve[];
};
