/** `youngClumpField`'s result, the input of the GPU bake of the two textures. */
export type YoungClumpField = {
  /** The 3D field, x fastest, mean 1. */
  field: Float32Array<ArrayBuffer>;
  /** What each height plane counts for in a column: its share of the layer, so that the columns keep a mean of 1. */
  weights: Float32Array<ArrayBuffer>;
};
