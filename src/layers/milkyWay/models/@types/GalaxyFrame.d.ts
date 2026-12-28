import type { GalaxyView } from './GalaxyView';

/** What one frame draws, in every view. The encode and the composite read this one value. */
export type GalaxyFrame = {
  /** Fills the model's own targets; clears them itself. */
  encode(encoder: GPUCommandEncoder, view: GalaxyView): void;
  /** Adds them to the picture. `add` is the caller's way to composite one target. */
  composite(
    pass: GPURenderPassEncoder,
    view: GalaxyView,
    add: (target: GPUTextureView) => void,
  ): void;
};
