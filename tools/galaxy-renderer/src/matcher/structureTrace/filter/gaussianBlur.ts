import { TRACE_COLUMNS, TRACE_ROWS } from '../structureTrace.constants';

// Read once: the test runner turns every use of an import into a getter call, too slow here.
const COLUMNS = TRACE_COLUMNS;
const ROWS = TRACE_ROWS;

/** Separable Gaussian on the log-polar grid: azimuth wraps, the edge rows repeat. */
export function gaussianBlur(grid: ArrayLike<number>, sigma: number): Float32Array {
  // A wide blur needs only every few cells.
  const stride = Math.max(1, Math.floor(sigma / 8));
  const taps = Math.floor((3 * sigma) / stride + 0.5);
  const kernel = Array.from({ length: 2 * taps + 1 }, (_, i) =>
    Math.exp(-0.5 * (((i - taps) * stride) / sigma) ** 2),
  );
  const total = kernel.reduce((a, b) => a + b);
  const across = new Float32Array(ROWS * COLUMNS);
  const out = new Float32Array(ROWS * COLUMNS);
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLUMNS; col++) {
      let sum = 0;
      for (let k = -taps; k <= taps; k++) {
        const x = (col + k * stride + 2 * COLUMNS) % COLUMNS;
        sum += kernel[k + taps]! * grid[row * COLUMNS + x]!;
      }
      across[row * COLUMNS + col] = sum / total;
    }
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLUMNS; col++) {
      let sum = 0;
      for (let k = -taps; k <= taps; k++) {
        const y = Math.min(ROWS - 1, Math.max(0, row + k * stride));
        sum += kernel[k + taps]! * across[y * COLUMNS + col]!;
      }
      out[row * COLUMNS + col] = sum / total;
    }
  return out;
}
