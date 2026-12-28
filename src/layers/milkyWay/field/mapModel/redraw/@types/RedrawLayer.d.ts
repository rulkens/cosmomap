/** One map as the edit would have it, cell by cell. */
export type RedrawLayer = {
  /** The cell's value with `weight` of the copied detail; null where the edit leaves it alone. */
  readonly at: (cell: number, weight: number) => number | null;
  /** How far the copied detail lies from the cell's own. */
  readonly differs: (cell: number) => number;
};
