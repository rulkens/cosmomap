/** All the painting shader reads of a galaxy, laid out as `paintPicture.wesl` declares it. */
export type PackedPainting = {
  readonly points: Float32Array<ArrayBuffer>; // 12 a point: the shader's `Point`
  readonly arms: Float32Array<ArrayBuffer>; // 8 an arm: its `Arm`
  readonly rings: Float32Array<ArrayBuffer>; // 15 a ring
  /** `PaintPictureParams` but for `side`, which is the picture's. */
  readonly uniforms: {
    readonly arms: number;
    readonly points: number;
    readonly radiusKpc: number;
    readonly bar: readonly [number, number, number, number];
    readonly end: readonly [number, number, number, number];
    readonly endRest: readonly [number, number, number, number];
    readonly kc: number;
    readonly atBarEnd: number;
  };
};
