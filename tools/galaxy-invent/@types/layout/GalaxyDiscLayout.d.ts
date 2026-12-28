import type { GalaxyLayoutBlob } from './GalaxyLayoutBlob';
import type { GalaxyLayoutHole } from './GalaxyLayoutHole';

/**
 * The disc of a galaxy that arms cannot describe. One layout feeds starlight and the dust
 * generator's guide, so light, cavities and dust belong together.
 */
export type GalaxyDiscLayout = {
  /** The whole disc: `share` is of the disc's light and sums to 1. */
  readonly stars: readonly GalaxyLayoutBlob[];
  readonly holes: readonly GalaxyLayoutHole[];
  /** Relative column: only the pattern counts. */
  readonly dust: {
    /** A generated map's mean face-on A_V, mag, where the type's default is wrong for the shape. */
    readonly av?: number;
    /** Standard deviation of ln(column) of the clumping laid over the shapes. */
    readonly lumpiness: number;
    /** How far noise bends the shapes' outlines: 1 frays a cloud, near 0 keeps a ring smooth. */
    readonly fray: number;
    readonly blobs: readonly GalaxyLayoutBlob[];
    /** Log-radial rows of the guide grid; a thin ring needs more than a cloud does. */
    readonly rings: number;
    /** Of the lumpiness noise. */
    readonly seed: number;
  };
};
