import { TRACE_COLUMNS, TRACE_ROWS } from '../structureTrace.constants';

/** A 3x3 median: stars and pixel noise go, linear brightness stays. */
export function despeckle(grid: Float32Array): Float32Array {
  const out = new Float32Array(grid.length);
  const window = new Float32Array(9);
  for (let row = 0; row < TRACE_ROWS; row++)
    for (let col = 0; col < TRACE_COLUMNS; col++) {
      for (let k = 0; k < 9; k++) {
        const y = Math.min(TRACE_ROWS - 1, Math.max(0, row + Math.floor(k / 3) - 1));
        const x = (col + (k % 3) - 1 + TRACE_COLUMNS) % TRACE_COLUMNS;
        window[k] = Math.max(0, grid[y * TRACE_COLUMNS + x]!);
      }
      window.sort();
      out[row * TRACE_COLUMNS + col] = window[4]!;
    }
  return out;
}
