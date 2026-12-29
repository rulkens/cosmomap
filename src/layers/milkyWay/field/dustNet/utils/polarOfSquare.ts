import { splineCoefficients } from '../../dustPatches/utils/splineCoefficients';

/** The cubic B-spline's four weights, `t` of a cell past the second one, into `out`. */
function weigh(t: number, out: Float64Array): void {
  const rest = 1 - t;
  out[0] = (rest * rest * rest) / 6;
  out[1] = (3 * t * t * t - 6 * t * t + 4) / 6;
  out[2] = (3 * rest * rest * rest - 6 * rest * rest + 4) / 6;
  out[3] = (t * t * t) / 6;
}

/**
 * A square map of amounts over [-1, 1]² read at the cells of a log-polar grid (ring by ring, from
 * radius `rMin` to 1), by the cubic spline through its square roots: every cell keeps its value and
 * none goes negative. A quilted map changes hard from cell to cell, and read bilinearly its lanes
 * came out as stair steps along the map's axes.
 */
export function polarOfSquare(
  square: Float32Array,
  az: number,
  rings: number,
  rMin: number,
): Float32Array<ArrayBuffer> {
  const side = Math.round(Math.sqrt(square.length));
  const coefficients = splineCoefficients(square.map(Math.sqrt), side, side);
  // Mirrored at the edges, as the coefficients were fitted.
  // By table: a read is 16 of them, over most of a million cells.
  const mirrored = Int32Array.from({ length: side + 4 }, (_, i) => {
    const m = Math.abs(i - 2) % (2 * side - 2);
    return m < side ? m : 2 * side - 2 - m;
  });
  const [across, down] = [new Float64Array(4), new Float64Array(4)];
  const out = new Float32Array(az * rings);
  const cos = Float32Array.from({ length: az }, (_, a) => Math.cos(((a + 0.5) / az) * 2 * Math.PI));
  const sin = Float32Array.from({ length: az }, (_, a) => Math.sin(((a + 0.5) / az) * 2 * Math.PI));
  for (let ring = 0; ring < rings; ring++) {
    const radius = rMin ** (1 - (ring + 0.5) / rings);
    for (let a = 0; a < az; a++) {
      const x = ((radius * cos[a]! + 1) * side) / 2 - 0.5;
      const y = ((radius * sin[a]! + 1) * side) / 2 - 0.5;
      const [left, top] = [Math.floor(x), Math.floor(y)];
      weigh(x - left, across);
      weigh(y - top, down);
      let sum = 0;
      for (let j = 0; j < 4; j++) {
        const row = mirrored[top + 1 + j]! * side;
        for (let i = 0; i < 4; i++) {
          sum += across[i]! * down[j]! * coefficients[row + mirrored[left + 1 + i]!]!;
        }
      }
      out[ring * az + a] = Math.max(0, sum) ** 2;
    }
  }
  return out;
}
