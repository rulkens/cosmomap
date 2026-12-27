import { TRACE_COLUMNS } from '../structureTrace.constants';

/** Azimuth reversed, so a clockwise spiral winds the same way as an anticlockwise one. */
export function mirrorColumns(grid: Float32Array): Float32Array {
  return grid.map(
    (_, i) =>
      grid[i - (i % TRACE_COLUMNS) + ((TRACE_COLUMNS - (i % TRACE_COLUMNS)) % TRACE_COLUMNS)]!,
  );
}
