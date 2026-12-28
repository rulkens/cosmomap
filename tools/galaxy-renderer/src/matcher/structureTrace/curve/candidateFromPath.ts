import type { TraceCandidate } from '../../../../@types/matcher/TraceCandidate';
import { sampleGrid } from '../grid/sampleGrid';
import type { TraceCandidatePath } from '../../../../@types/matcher/TraceCandidatePath';
import {
  TRACE_COLUMNS,
  TRACE_NODE_COLUMNS,
  TRACE_ROWS,
  TRACE_SLOPES,
  TRACE_STRIDE,
} from '../structureTrace.constants';
import { snapToCrest } from './snapToCrest';

/** Resamples a path of segments into nodes and moves them onto the crest. */
export function candidateFromPath(
  path: TraceCandidatePath,
  bank: readonly Float32Array[],
  passes: Parameters<typeof snapToCrest>[2],
): TraceCandidate {
  const perSegment = TRACE_STRIDE / TRACE_NODE_COLUMNS;
  const count = path.length * perSegment + 1;
  const segmentOf = (n: number) => Math.min(path.length - 1, Math.floor(n / perSegment));
  const ridge = path.map(({ segment, row, slope }) => {
    let sum = 0;
    for (let t = 0; t < TRACE_STRIDE; t++) {
      const y = Math.min(
        TRACE_ROWS - 1,
        Math.max(0, row + (TRACE_SLOPES[slope]! * (t + 0.5)) / TRACE_STRIDE),
      );
      sum += sampleGrid(bank[slope]!, Math.floor(y), (segment * TRACE_STRIDE + t) % TRACE_COLUMNS);
    }
    return sum / TRACE_STRIDE;
  });
  const columns = Array.from(
    { length: count },
    (_, n) => path[0]!.segment * TRACE_STRIDE + n * TRACE_NODE_COLUMNS,
  );
  const rows = columns.map((_, n) => {
    const { row, slope } = path[segmentOf(n)]!;
    return row + TRACE_SLOPES[slope]! * ((n - segmentOf(n) * perSegment) / perSegment);
  });
  return {
    columns,
    rows: snapToCrest(columns, rows, passes),
    response: columns.map((_, n) => path[segmentOf(n)]!.response),
    ridge: columns.map((_, n) => ridge[segmentOf(n)]!),
  };
}
