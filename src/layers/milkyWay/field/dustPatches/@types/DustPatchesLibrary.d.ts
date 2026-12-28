/** The patch sources as the shader reads them. */
export type DustPatchesLibrary = {
  /** Twelve floats a cell, the shader's `Cell`. */
  cells: Float32Array<ArrayBuffer>;
  /** Per galaxy: first cell, width, height, winding (1 = with azimuth). */
  galaxies: Uint32Array<ArrayBuffer>;
  /** Cells a block may be copied from around: x | y << 12 | galaxy << 24. */
  centres: Uint32Array<ArrayBuffer>;
};
