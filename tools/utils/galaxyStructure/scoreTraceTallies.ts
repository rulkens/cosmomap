import type { TraceScore } from '../../@types/galaxyStructure/TraceScore';
import type { TraceTally } from '../../@types/galaxyStructure/TraceTally';
import { median } from '../perf/median';
import { percentile } from '../perf/percentile';

/** The scores of one galaxy, or of several pooled by length. */
export function scoreTraceTallies(tallies: readonly TraceTally[]): TraceScore {
  const sum = (of: (t: TraceTally) => number): number => tallies.reduce((n, t) => n + of(t), 0);
  const ratio = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);
  const crest = tallies.flatMap((t) => t.crestErrors);
  const width = tallies.flatMap((t) => t.widthErrors);
  const correlations = tallies.flatMap((t) => t.widthCorrelations);
  const falseLength = sum((t) => t.falseLength);
  return {
    armFound: ratio(
      sum((t) => t.foundLength),
      sum((t) => t.clearLength),
    ),
    armFalse: ratio(falseLength, falseLength + sum((t) => t.trueLength)),
    crestMedian: crest.length > 0 ? median(crest) : null,
    crestP90: crest.length > 0 ? percentile(crest, 90) : null,
    widthErrorMedian: width.length > 0 ? median(width.map(Math.abs)) : null,
    widthBias: width.length > 0 ? median(width) : null,
    widthCorrelation: ratio(
      correlations.reduce((n, c) => n + c.r * c.length, 0),
      correlations.reduce((n, c) => n + c.length, 0),
    ),
    spurRecall: ratio(
      sum((t) => t.spursFound),
      sum((t) => t.spurs),
    ),
    spurPrecision: ratio(
      sum((t) => t.spursFound),
      sum((t) => t.tracedSpurs),
    ),
  };
}
