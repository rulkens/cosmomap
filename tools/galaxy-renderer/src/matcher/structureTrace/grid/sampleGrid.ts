import { TRACE_COLUMNS, TRACE_ROWS } from '../structureTrace.constants';

// Read once: the test runner turns every use of an import into a getter call, too slow here.
const COLUMNS = TRACE_COLUMNS;
const ROWS = TRACE_ROWS;

/** Bilinear read at a fractional (row, column); azimuth wraps, the edge rows repeat. */
export function sampleGrid(grid: ArrayLike<number>, row: number, column: number): number {
  const y = Math.min(ROWS - 1, Math.max(0, row));
  const x = ((column % COLUMNS) + COLUMNS) % COLUMNS;
  const y0 = Math.floor(y);
  const y1 = Math.min(ROWS - 1, y0 + 1);
  const x0 = Math.floor(x) % COLUMNS;
  const x1 = (x0 + 1) % COLUMNS;
  const fx = x - Math.floor(x);
  const top = grid[y0 * COLUMNS + x0]! * (1 - fx) + grid[y0 * COLUMNS + x1]! * fx;
  const bottom = grid[y1 * COLUMNS + x0]! * (1 - fx) + grid[y1 * COLUMNS + x1]! * fx;
  return top * (1 - (y - y0)) + bottom * (y - y0);
}
