import { sampleGrid } from '../grid/sampleGrid';
import { medianFilter1d } from '../medianFilter1d';
import { smooth1d } from '../smooth1d';
import { TRACE_NODE_COLUMNS, TRACE_ROWS } from '../structureTrace.constants';

/**
 * Moves a path's rows onto the crest across it: first within a wide reach on a soft blur, then
 * finely. A small cost per cell of travel keeps it off a brighter neighbour.
 */
export function snapToCrest(
  columns: readonly number[],
  rows: ArrayLike<number>,
  passes: readonly { readonly grid: Float32Array; readonly reach: number }[],
): number[] {
  let moved = Array.from(rows);
  for (const { grid, reach } of passes) {
    const offsets = Array.from({ length: 4 * reach + 1 }, (_, i) => i / 2 - reach);
    const tilt = smooth1d(
      moved.map((row, n) => {
        const a = Math.max(0, n - 1);
        const b = Math.min(moved.length - 1, n + 1);
        return b === a ? 0 : (moved[b]! - moved[a]!) / ((b - a) * TRACE_NODE_COLUMNS);
      }),
      2,
    ).map(Math.atan);
    const along = offsets.map((w) =>
      smooth1d(
        moved.map((row, n) =>
          sampleGrid(grid, row + w * Math.cos(tilt[n]!), columns[n]! - w * Math.sin(tilt[n]!)),
        ),
        3,
      ),
    );
    const shift = moved.map((_, n) => {
      let best = 0;
      let bestValue = -Infinity;
      offsets.forEach((w, i) => {
        const value = along[i]![n]! - 0.004 * Math.abs(w);
        if (value > bestValue) {
          bestValue = value;
          best = w;
        }
      });
      return best;
    });
    const steady = smooth1d(medianFilter1d(shift, 7), 2);
    moved = moved.map((row, n) =>
      Math.min(TRACE_ROWS - 1, Math.max(0, row + steady[n]! * Math.cos(tilt[n]!))),
    );
  }
  return moved;
}
