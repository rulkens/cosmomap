/** One heat plane with the heads it weights, each pre-multiplied by it for interpolation. */
export type CrestField = {
  readonly width: number;
  readonly height: number;
  readonly heat: Float32Array;
  readonly offsetX: Float32Array;
  readonly offsetY: Float32Array;
  readonly logWidth: Float32Array;
  readonly cos2: Float32Array;
  readonly sin2: Float32Array;
  readonly coverage: Uint8Array;
};
