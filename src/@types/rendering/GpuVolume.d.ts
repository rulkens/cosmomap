import type { PlacedVolume } from './PlacedVolume';

/** A density volume ready to draw. */
export type GpuVolume = PlacedVolume & {
  /** Multiplies the sample before the clamp to 1. */
  readonly gain: number;
};
