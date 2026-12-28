/** A map grid's cells and their places, and what a polar and a square grid do differently. */
export type RedrawCells = {
  readonly columns: number;
  readonly x: Float32Array;
  readonly z: Float32Array;
  readonly radius: Float32Array;
  /** The area of a cell of each row, in disc radii². */
  readonly areas: Float64Array;
  /** The cell nearest a place. */
  readonly nearest: (x: number, z: number) => number;
  /** The cell `by` radians further round the centre than `cell`. */
  readonly turned: (cell: number, by: number) => number;
  /** Each cell's mean within `sigma` disc radii each way. */
  readonly blur: (values: Float32Array, sigma: number) => Float32Array<ArrayBuffer>;
};
