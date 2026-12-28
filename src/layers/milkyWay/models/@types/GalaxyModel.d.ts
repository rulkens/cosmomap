import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { GalaxyModelSync } from './GalaxyModelSync';

/** One way to draw a galaxy: its pipelines, made once, and one galaxy's state. */
export type GalaxyModel<Tuning> = {
  /** Once a frame while this model is on: build what is missing, and say what to draw. */
  sync(tuning: Tuning, eye: Readonly<Vec3>): GalaxyModelSync;
  /** The off edge: let go of what one galaxy holds. A second call does nothing. */
  release(): void;
  destroy(): void;
};
