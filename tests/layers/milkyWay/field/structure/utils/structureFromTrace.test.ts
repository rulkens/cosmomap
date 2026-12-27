import { describe, expect, it } from 'vitest';
import { DEFAULT_GALAXY_FIELD_TUNING as TUNING } from '../../../../../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import { structureFromTrace } from '../../../../../../src/layers/milkyWay/field/structure/utils/structureFromTrace';
import type { GalaxyCurve } from '../../../../../../src/@types/galaxy/GalaxyCurve';

/** A straight radial run, so arc length equals radius travelled. */
const run = (radii: readonly number[], parent: number | null): GalaxyCurve => ({
  kind: parent === null ? 'arm' : 'spur',
  parent,
  significance: 0.8,
  nodes: radii.map((radius) => ({ angle: 1, radius, width: 0.05, contrast: 0.6 })),
});

describe('structureFromTrace', () => {
  it('places measure by arc length and tapers gas only at loose ends', () => {
    const [arm, spur] = structureFromTrace(
      [run([0.2, 0.3, 0.6, 1], null), run([0.3, 0.45, 0.6], 0)],
      TUNING,
    ).curves;
    expect(arm!.nodes.map((n) => n.measure)).toEqual([
      0,
      expect.closeTo(0.125),
      expect.closeTo(0.5),
      1,
    ]);
    expect(arm!.nodes.map((n) => n.gas)).toEqual([0, expect.any(Number), expect.closeTo(0.8), 0]);
    expect(spur!.parent).toBe(0);
    expect(spur!.nodes[0]!.gas).toBeCloseTo(0.8);
    expect(spur!.nodes[2]!.gas).toBe(0);
  });

  it('keeps the traced width at the default knobs', () => {
    const node = structureFromTrace([run([0.2, 1], null)], TUNING).curves[0]!.nodes[0]!;
    expect(node.width).toBeCloseTo(0.05);
  });

  it('applies the width and contrast knobs relative to their defaults', () => {
    const arms = {
      ...TUNING.arms,
      widthScale: 2 * TUNING.arms.widthScale,
      contrast: 1 + 2 * (TUNING.arms.contrast - 1),
    };
    const node = structureFromTrace([run([0.2, 1], null)], { ...TUNING, arms }).curves[0]!
      .nodes[0]!;
    expect(node.width).toBeCloseTo(0.1);
    expect(node.contrast).toBeCloseTo(1.2);
  });

  it('drops a curve with no length and re-indexes parents around it', () => {
    const structure = structureFromTrace(
      [run([0.5], null), run([0.2, 0.9], null), run([0.4, 0.7], 1), run([0.1, 0.2], 0)],
      TUNING,
    );
    expect(structure.curves.map((c) => c.parent)).toEqual([null, 0, null]);
    expect([structure.rMin, structure.rMax]).toEqual([0.1, 0.9]);
  });
});
