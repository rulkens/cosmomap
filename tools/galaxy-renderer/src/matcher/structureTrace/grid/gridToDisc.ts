import type { TracePoint } from '../../../../@types/matcher/TracePoint';
import { TRACE_ROWS, TRACE_STEP } from '../structureTrace.constants';

/** A log-polar grid point in the disc plane, radius 1 at the outer row. */
export function gridToDisc({ column, row }: TracePoint): [number, number] {
  const radius = Math.exp((row - (TRACE_ROWS - 1)) * TRACE_STEP);
  return [radius * Math.cos(column * TRACE_STEP), radius * Math.sin(column * TRACE_STEP)];
}
