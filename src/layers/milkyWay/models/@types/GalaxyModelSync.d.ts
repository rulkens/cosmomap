import type { GalaxyFrame } from './GalaxyFrame';

export type GalaxyModelSync = {
  /** A compile, bake or build is still running. */
  readonly pending: boolean;
  /** Null: nothing to draw yet. */
  readonly frame: GalaxyFrame | null;
};
