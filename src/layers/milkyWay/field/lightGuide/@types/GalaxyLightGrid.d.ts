/**
 * Where a light guide's cells lie, lengths in the disc's outer radius: all that differs between
 * a polar and a square guide. Cells are row-major, `columns` x `rows`.
 */
export type GalaxyLightGrid = {
  readonly columns: number;
  readonly rows: number;
  /** Whether the last column meets the first. */
  readonly wraps: boolean;
  cellArea(row: number): number;
  /** Fractional (column, row) indices of a disc point; cell centres are whole numbers. */
  at(x: number, z: number): readonly [number, number];
  /** The disc point a share (u, v) of the way across a cell. */
  pointIn(cell: number, u: number, v: number): readonly [number, number];
  /** Area of the middle no cell covers; it takes the mean of row 0. */
  readonly coreArea: number;
};
