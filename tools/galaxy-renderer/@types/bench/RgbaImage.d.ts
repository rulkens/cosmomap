/** A float image, 4 channels a pixel, row-major without padding. */
export type RgbaImage = {
  readonly width: number;
  readonly height: number;
  readonly data: Float32Array;
};
