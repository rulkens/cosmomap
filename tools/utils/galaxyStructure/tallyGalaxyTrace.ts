import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { CurveSample } from '../../@types/galaxyStructure/CurveSample';
import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import type { TraceTally } from '../../@types/galaxyStructure/TraceTally';
import type { WeightedSample } from '../../@types/galaxyStructure/WeightedSample';
import { compareGalaxyTraces } from './compareGalaxyTraces';
import { curveSamples } from './curveSamples';
import { matchTolerance } from './matchTolerance';
import { nearestSample } from './nearestSample';
import { pearsonCorrelation } from './pearsonCorrelation';

function weighted(curve: Pick<GalaxyArmCurve, 'nodes'>): WeightedSample[] {
  const points = curveSamples(curve).map((s) => ({ ...s, doubtful: s.unsure === true }));
  const gap = (a: CurveSample, b: CurveSample): number => Math.hypot(a.x - b.x, a.y - b.y);
  return points.map((p, i) => ({
    ...p,
    length: (gap(p, points[i - 1] ?? p) + gap(p, points[i + 1] ?? p)) / 2,
  }));
}

/** Only arms are scored by length; unsure arms, spurs and filaments only excuse a traced arm. */
export function tallyGalaxyTrace(
  traced: readonly Pick<GalaxyCurve, 'kind' | 'nodes'>[],
  truth: readonly GalaxyArmCurve[],
): TraceTally {
  const arms = truth.filter((c) => c.kind === 'arm').map(weighted);
  const clear = arms.flat().filter((s) => !s.doubtful);
  const excused = [
    ...arms.flat().filter((s) => s.doubtful),
    ...truth.filter((c) => c.kind !== 'arm').flatMap(weighted),
  ];
  const tracedArms = traced.filter((c) => c.kind === 'arm').flatMap(weighted);

  const on = (s: WeightedSample, to: readonly WeightedSample[]) => {
    if (to.length === 0) return null;
    const hit = nearestSample(s, to);
    return hit.distance <= matchTolerance(hit.sample.width) ? hit : null;
  };

  let trueLength = 0;
  let falseLength = 0;
  const crestErrors: number[] = [];
  const widthErrors: number[] = [];
  for (const s of tracedArms) {
    const hit = on(s, clear);
    if (hit) {
      trueLength += s.length;
      crestErrors.push(hit.distance);
      widthErrors.push(s.width - hit.sample.width);
    } else if (!on(s, excused)) {
      falseLength += s.length;
    }
  }

  let clearLength = 0;
  let foundLength = 0;
  const widthCorrelations: { r: number; length: number }[] = [];
  for (const arm of arms) {
    const widths: (readonly [number, number])[] = [];
    let length = 0;
    for (const s of arm) {
      if (s.doubtful) continue;
      clearLength += s.length;
      if (tracedArms.length === 0) continue;
      const hit = nearestSample(s, tracedArms);
      if (hit.distance > matchTolerance(s.width)) continue;
      foundLength += s.length;
      length += s.length;
      widths.push([s.width, hit.sample.width]);
    }
    // Shorter than this, a correlation says nothing about following the width along an arm.
    const r = length >= 0.2 ? pearsonCorrelation(widths) : null;
    if (r !== null) widthCorrelations.push({ r, length });
  }

  const isClear = (c: GalaxyArmCurve): boolean => c.nodes.every((n) => !n.unsure);
  const spurs = truth.filter((c) => c.kind === 'spur' && isClear(c));
  const tracedSpurs = traced.filter((c) => c.kind === 'spur');
  return {
    clearLength,
    foundLength,
    trueLength,
    falseLength,
    crestErrors,
    widthErrors,
    widthCorrelations,
    spurs: spurs.length,
    spursFound: compareGalaxyTraces(tracedSpurs, spurs).matches.length,
    tracedSpurs: tracedSpurs.length,
  };
}
