import type { RedrawPoint } from '../@types/RedrawPoint';
import {
  REDRAW_FEATHER,
  REDRAW_SEAM,
  REDRAW_SEAM_OFFSETS,
  REDRAW_SIDE,
} from '../data/redraw.constants';

const CELL = 2 / REDRAW_SIDE;
const coreOf = (point: RedrawPoint) => point.width + REDRAW_SEAM.core;

/** The offsets of one side of a stretch where the two pictures differ least, running smoothly. */
function seamOf(
  stretch: readonly RedrawPoint[],
  normals: readonly (readonly [number, number])[],
  side: number,
  unlike: (x: number, z: number) => number,
): number[] {
  const count = REDRAW_SEAM_OFFSETS;
  const offset = (i: number, k: number) =>
    coreOf(stretch[i]!) + (REDRAW_SEAM.play * k) / (count - 1);
  const back: number[][] = [];
  let total = new Array<number>(count).fill(0);
  stretch.forEach(({ x, z }, i) => {
    const came: number[] = [];
    total = total.map((_, k) => {
      let best = k;
      for (const j of [k - 1, k + 1]) {
        if (j >= 0 && j < count && total[j]! < total[best]!) best = j;
      }
      came.push(best);
      const s = side * offset(i, k);
      return total[best]! + unlike(x + normals[i]![0] * s, z + normals[i]![1] * s);
    });
    back.push(came);
  });
  let k = total.indexOf(Math.min(...total));
  const out = new Array<number>(stretch.length);
  for (let i = stretch.length - 1; i >= 0; i--) {
    out[i] = offset(i, k);
    k = back[i]![k]!;
  }
  return out;
}

/**
 * How much of the generated picture each cell takes, 0 to 1, over the `REDRAW_SIDE`² grid: all of
 * it by a changed stretch, none far off. The edge runs where `unlike`, the difference of the two
 * pictures at a place, is least.
 */
export function seamWeights(
  stretches: readonly (readonly RedrawPoint[])[],
  unlike: (x: number, z: number) => number,
): Float32Array {
  const weights = new Float32Array(REDRAW_SIDE * REDRAW_SIDE);
  const at = (i: number) => (i + 0.5) * CELL - 1;
  const cellOf = (v: number) => Math.min(REDRAW_SIDE - 1, Math.max(0, Math.floor((v + 1) / CELL)));
  const nearest = new Float32Array(weights.length);
  const station = new Int32Array(weights.length);
  for (const stretch of stretches) {
    const normals = stretch.map((point, i) => {
      const [a, b] = [stretch[i - 1] ?? point, stretch[i + 1] ?? point];
      const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return [(a.z - b.z) / length, (b.x - a.x) / length] as const;
    });
    const seams = [-1, 1].map((side) => seamOf(stretch, normals, side, unlike));

    nearest.fill(Infinity);
    const touched: number[] = [];
    stretch.forEach((point, i) => {
      const reach = coreOf(point) + REDRAW_SEAM.play + REDRAW_FEATHER;
      for (let row = cellOf(point.z - reach); row <= cellOf(point.z + reach); row++) {
        for (let column = cellOf(point.x - reach); column <= cellOf(point.x + reach); column++) {
          const distance = Math.hypot(at(column) - point.x, at(row) - point.z);
          const cell = row * REDRAW_SIDE + column;
          if (distance >= reach || distance >= nearest[cell]!) continue;
          if (nearest[cell] === Infinity) touched.push(cell);
          nearest[cell] = distance;
          station[cell] = i;
        }
      }
    });
    for (const cell of touched) {
      const i = station[cell]!;
      const point = stretch[i]!;
      const across =
        (at(cell % REDRAW_SIDE) - point.x) * normals[i]![0] +
        (at(Math.floor(cell / REDRAW_SIDE)) - point.z) * normals[i]![1];
      const seam = seams[across < 0 ? 0 : 1]![i]!;
      const t = Math.min(
        1,
        Math.max(0, (seam + REDRAW_FEATHER - nearest[cell]!) / (2 * REDRAW_FEATHER)),
      );
      weights[cell] = Math.max(weights[cell]!, t * t * (3 - 2 * t));
    }
  }
  return weights;
}
