import type { DustScoreImage } from '../../../../@types/matcher/DustScoreImage';
import { TRACE_COLUMNS, TRACE_COVERAGE_MARGIN, TRACE_ROWS } from '../structureTrace.constants';
import { sampleDiscLogPolar } from './sampleDiscLogPolar';

/**
 * Cells of the log-polar grid where nothing may be traced: unobserved, or within a margin of
 * it, where the step at the border would itself read as a ridge.
 */
export function sampleCoverage(
  image: DustScoreImage,
  coverage: ArrayLike<number>,
  inclination: number,
  majorAxisAngle: number,
): Uint8Array {
  const observed = sampleDiscLogPolar(
    { ...image, column: Float32Array.from(coverage, (v) => (v ? 1 : 0)) },
    inclination,
    majorAxisAngle,
  );
  const reach = TRACE_COVERAGE_MARGIN;
  const near = new Uint8Array(observed.length);
  const out = new Uint8Array(observed.length);
  for (let row = 0; row < TRACE_ROWS; row++)
    for (let col = 0; col < TRACE_COLUMNS; col++)
      for (let d = -reach; d <= reach; d++)
        if (observed[row * TRACE_COLUMNS + ((col + d + TRACE_COLUMNS) % TRACE_COLUMNS)]! < 0.99)
          near[row * TRACE_COLUMNS + col] = 1;
  for (let row = 0; row < TRACE_ROWS; row++)
    for (let col = 0; col < TRACE_COLUMNS; col++)
      for (let d = -reach; d <= reach; d++) {
        const r = Math.min(TRACE_ROWS - 1, Math.max(0, row + d));
        if (near[r * TRACE_COLUMNS + col]) out[row * TRACE_COLUMNS + col] = 1;
      }
  return out;
}
