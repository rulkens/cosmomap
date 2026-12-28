/** Per cell of one grid, what an edit asks of it: up to four copies. */
export type CellSources = {
  /** Fills the cell's entries below; cheap after the first time. */
  readonly ask: (cell: number) => void;
  /** `CELL_SOURCES` a cell: the source cells and their shares, summing to 1. */
  readonly from: Int32Array;
  readonly weight: Float32Array;
  /** The turn of the largest share. */
  readonly turn: Float32Array;
};
