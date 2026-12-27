import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { TraceComparison } from '../../@types/galaxyStructure/TraceComparison';
import type { CurveSample } from '../../@types/galaxyStructure/CurveSample';
import { curveSamples } from './curveSamples';
import { matchTolerance } from './matchTolerance';
import { nearestSample } from './nearestSample';
import { median } from '../perf/median';
import { percentile } from '../perf/percentile';

const MIN_OVERLAP = 0.5;

const medianOrNull = (values: readonly number[]): number | null =>
  values.length > 0 ? median(values) : null;

/**
 * The real-image benchmark: an automatic trace against the owner's corrected one. A corrected
 * curve is found when one automatic curve runs within tolerance of at least half of it, and that
 * automatic curve spends at least half of its own length on it. Pairing is one to one, best first.
 */
export function compareGalaxyTraces(
  auto: readonly Pick<GalaxyCurve, 'nodes'>[],
  truth: readonly Pick<GalaxyCurve, 'nodes'>[],
): TraceComparison {
  const autoSamples = auto.map(curveSamples);
  const truthSamples = truth.map(curveSamples);
  const candidates: { auto: number; truth: number; score: number }[] = [];
  truthSamples.forEach((t, ti) => {
    autoSamples.forEach((a, ai) => {
      if (t.length === 0 || a.length === 0) return;
      const covered = (from: CurveSample[], to: CurveSample[]): number =>
        from.filter((s) => {
          const hit = nearestSample(s, to);
          const width = from === t ? s.width : hit.sample.width;
          return hit.distance <= matchTolerance(width);
        }).length / from.length;
      const ofTruth = covered(t, a);
      const ofAuto = covered(a, t);
      if (ofTruth >= MIN_OVERLAP && ofAuto >= MIN_OVERLAP) {
        candidates.push({ auto: ai, truth: ti, score: ofTruth * ofAuto });
      }
    });
  });
  candidates.sort((p, q) => q.score - p.score);

  const usedAuto = new Set<number>();
  const usedTruth = new Set<number>();
  const matches: TraceComparison['matches'][number][] = [];
  const crestDistances: number[] = [];
  for (const c of candidates) {
    if (usedAuto.has(c.auto) || usedTruth.has(c.truth)) continue;
    usedAuto.add(c.auto);
    usedTruth.add(c.truth);
    const a = autoSamples[c.auto]!;
    const t = truthSamples[c.truth]!;
    // Only where both curves run: what one has beyond the other is an end error, not a crest error.
    const alongside = (from: CurveSample[], to: CurveSample[]) =>
      from
        .map((s) => ({ s, hit: nearestSample(s, to) }))
        .filter(({ hit }) => hit.sample !== to[0] && hit.sample !== to.at(-1));
    const shared = alongside(a, t);
    const pairs = shared.length > 0 ? shared : a.map((s) => ({ s, hit: nearestSample(s, t) }));
    // Both ways, or the tip of a kink only the corrected curve has is never measured.
    crestDistances.push(...[...pairs, ...alongside(t, a)].map((p) => p.hit.distance));
    const distance = (p: CurveSample, q: CurveSample): number => Math.hypot(p.x - q.x, p.y - q.y);
    // A tracer may run a curve either way, so ends are paired by whichever order fits.
    const flipped =
      distance(a[0]!, t.at(-1)!) + distance(a.at(-1)!, t[0]!) <
      distance(a[0]!, t[0]!) + distance(a.at(-1)!, t.at(-1)!);
    matches.push({
      auto: c.auto,
      truth: c.truth,
      crestError: median(pairs.map((p) => p.hit.distance)),
      startError: distance(flipped ? a.at(-1)! : a[0]!, t[0]!),
      endError: distance(flipped ? a[0]! : a.at(-1)!, t.at(-1)!),
      widthError: median(pairs.map((p) => Math.abs(p.s.width - p.hit.sample.width))),
    });
  }
  return {
    matches,
    missed: truth.map((_, i) => i).filter((i) => !usedTruth.has(i)),
    extra: auto.map((_, i) => i).filter((i) => !usedAuto.has(i)),
    medianCrestError: medianOrNull(matches.map((m) => m.crestError)),
    p90CrestError: crestDistances.length > 0 ? percentile(crestDistances, 90) : null,
    maxCrestError: crestDistances.reduce<number | null>((m, d) => Math.max(m ?? 0, d), null),
    medianStartError: medianOrNull(matches.map((m) => m.startError)),
    medianEndError: medianOrNull(matches.map((m) => m.endError)),
    medianWidthError: medianOrNull(matches.map((m) => m.widthError)),
  };
}
