import type { DustLayerUniformValues } from './DustLayerUniformValues';

/** What the map-read layer draws from: its uniform values the mipped column square and the shape volume. */
export type FieldDustLayer = {
  readonly values: DustLayerUniformValues;
  /** Real parsecs per world unit, what the noise's lengths are in. */
  readonly pcPerUnit: number;
  readonly column: GPUTexture;
  readonly shape: GPUTexture;
  /** The camera window (`dustWindowBake.wesl`). */
  readonly window: GPUTexture;
};
