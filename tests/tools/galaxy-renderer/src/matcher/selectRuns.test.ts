/** Selection on hand-made proposals: thresholds, duplicates and spurs. */
import { describe, expect, it } from 'vitest';

import { selectRuns } from '../../../../../tools/galaxy-renderer/src/matcher/structureTrace/curve/selectRuns';
import { TRACE_THRESHOLDS } from '../../../../../tools/galaxy-renderer/src/matcher/structureTrace/structureTrace.constants';

/** A straight run of nodes on the log-polar grid. */
function line(column: number, row: number, slope: number, nodes = 40) {
  return {
    columns: Array.from({ length: nodes }, (_, n) => column + 4 * n),
    rows: Array.from({ length: nodes }, (_, n) => row + slope * n),
  };
}
const flat = (p: number, nodes = 40) => Array.from({ length: nodes }, () => p);

describe('selectRuns', () => {
  it('keeps a likely run once, however many proposals follow it', () => {
    const runs = selectRuns(
      [line(0, 150, 1), line(0, 151, 1), line(256, 150, 1)],
      [flat(0.9), flat(0.8), flat(0.6)],
      TRACE_THRESHOLDS[0]!,
    );
    // The third is nowhere near likely enough to start a run, the second is the first again.
    expect(runs).toHaveLength(1);
    expect(runs[0]!.probability).toBeCloseTo(0.9);
  });

  it('cuts a run where it is unlikely, and drops what is left too short', () => {
    const p = flat(0.9).map((v, n) => (n === 30 ? 0.1 : v));
    const runs = selectRuns([line(0, 150, 1)], [p], TRACE_THRESHOLDS[0]!);
    expect(runs.map((r) => r.points.length)).toEqual([30]);
  });
});
