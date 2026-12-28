import { describe, expect, it } from 'vitest';
import type { GalaxyCurve } from '../../../../src/@types/galaxy/GalaxyCurve';
import { compareGalaxyTraces } from '../../../../tools/utils/galaxyStructure/compareGalaxyTraces';

function arm(start: number, from = 0.2, to = 0.9, shift = 0, width = 0.05): GalaxyCurve {
  return {
    kind: 'arm',
    parent: null,
    significance: 1,
    nodes: Array.from({ length: 30 }, (_, i) => {
      const radius = from + ((to - from) * i) / 29;
      return { angle: start + 3 * Math.log(radius), radius: radius + shift, width, contrast: 0.5 };
    }),
  };
}

describe('compareGalaxyTraces', () => {
  it('is perfect against itself', () => {
    const out = compareGalaxyTraces([arm(0), arm(Math.PI)], [arm(Math.PI), arm(0)]);
    expect(out.matches).toHaveLength(2);
    expect(out.missed).toEqual([]);
    expect(out.extra).toEqual([]);
    expect(out.medianCrestError).toBeCloseTo(0, 3);
    expect(out.medianEndError).toBeCloseTo(0, 3);
  });

  it('counts a missed arm and a false one', () => {
    const out = compareGalaxyTraces([arm(0), arm(1.5)], [arm(0), arm(Math.PI)]);
    expect(out.matches.map((m) => [m.auto, m.truth])).toEqual([[0, 0]]);
    expect(out.missed).toEqual([1]);
    expect(out.extra).toEqual([1]);
  });

  it('measures a short end as an end error, not a crest error', () => {
    const out = compareGalaxyTraces([arm(0, 0.2, 0.75)], [arm(0, 0.2, 0.9)]);
    expect(out.matches).toHaveLength(1);
    expect(out.medianCrestError).toBeLessThan(0.005);
    expect(out.medianStartError).toBeCloseTo(0, 3);
    expect(out.medianEndError).toBeGreaterThan(0.15);
  });

  it('measures offset and width, whichever way the curve runs', () => {
    const auto = arm(0, 0.2, 0.9, 0.015, 0.08);
    const out = compareGalaxyTraces([{ ...auto, nodes: [...auto.nodes].reverse() }], [arm(0)]);
    expect(out.medianCrestError).toBeGreaterThan(0.005);
    expect(out.medianCrestError).toBeLessThan(0.02);
    expect(out.medianWidthError).toBeCloseTo(0.03);
    expect(out.medianStartError).toBeCloseTo(0.015, 2);
  });

  it('shows one dragged node in the maximum, which the median does not', () => {
    const truth = arm(0);
    const nodes = truth.nodes.map((n, i) => (i === 15 ? { ...n, radius: n.radius + 0.1 } : n));
    const out = compareGalaxyTraces([arm(0), arm(Math.PI)], [{ ...truth, nodes }, arm(Math.PI)]);
    expect(out.matches).toHaveLength(2);
    expect(out.medianCrestError).toBeLessThan(0.001);
    expect(out.maxCrestError).toBeGreaterThan(0.05);
    expect(out.p90CrestError).toBeLessThan(out.maxCrestError!);
  });

  it('has no medians when nothing matches', () => {
    expect(compareGalaxyTraces([], [arm(0)]).medianCrestError).toBeNull();
  });
});
