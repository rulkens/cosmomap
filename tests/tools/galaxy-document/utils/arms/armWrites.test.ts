/** Risk: an arm slider flattens what was traced, loses a spur, or cannot be dragged back. */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import { GALAXY_MEASURES } from '../../../../../tools/galaxy-document/data/galaxyMeasures.constants';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';
import { invented } from '../../../../layers/milkyWay/field/drawnArms/inventedSpiral';

const [one, two] = barredGalaxy.arms as [GalaxyArmCurve, GalaxyArmCurve];
/** Tighter than its twin, with a kink in the middle. */
const bent: GalaxyArmCurve = {
  ...two,
  nodes: two.nodes.map((n, i) => ({ ...n, angle: n.angle * 1.3 + (i === 8 ? 0.15 : 0) })),
};
const spur: GalaxyArmCurve = {
  ...one,
  id: 'spur-1',
  kind: 'spur',
  parent: 'arm-1',
  // A whole turn off its parent, as traced curves can be.
  nodes: [0, 1, 2].map((i) => ({
    ...one.nodes[6 + i]!,
    angle: one.nodes[6]!.angle + i * 0.1 + 2 * Math.PI,
    radius: one.nodes[6]!.radius * (1 + i * 0.1),
  })),
};
const galaxy = { ...barredGalaxy, arms: [one, bent, spur] };
const ROWS = ['arms.pitch', 'arms.strength', 'arms.width'] as const;

describe('the arm rows', () => {
  it.each(ROWS)('reads back what %s wrote', (name) => {
    const { read, write } = GALAXY_MEASURES[name];
    const value = read(galaxy)! * 1.2;
    expect(read(write!(galaxy, value))).toBeCloseTo(value, 6);
  });

  it('keeps a bent arm bent and its spur on it when the pitch moves', () => {
    const after = GALAXY_MEASURES['arms.pitch'].write!(galaxy, 30);
    const [a, b, s] = after.arms as [GalaxyArmCurve, GalaxyArmCurve, GalaxyArmCurve];
    const step = (curve: GalaxyArmCurve, i: number): number =>
      curve.nodes[i + 1]!.angle - curve.nodes[i]!.angle;
    expect(step(b, 7) / step(b, 2)).toBeCloseTo(step(bent, 7) / step(bent, 2), 9);
    // The spur's root was on the parent's seventh point, a lap away, and still is.
    expect(s.nodes[0]!.angle - 2 * Math.PI).toBeCloseTo(a.nodes[6]!.angle, 9);
  });

  it('returns the curves when the pitch goes out and back', () => {
    const { read, write } = GALAXY_MEASURES['arms.pitch'];
    const back = write!(write!(galaxy, 35), read(galaxy)!);
    back.arms.forEach((curve, i) =>
      curve.nodes.forEach((n, j) =>
        expect(n.angle).toBeCloseTo(galaxy.arms[i]!.nodes[j]!.angle, 9),
      ),
    );
  });

  it('writes nothing for the value already there', () => {
    for (const name of ROWS) {
      const { read, write } = GALAXY_MEASURES[name];
      expect(write!(galaxy, read(galaxy)!), name).toBe(galaxy);
    }
  });

  it.each(ROWS)(
    "moves a generated galaxy's recipe with %s, and never a measured drawing",
    (name) => {
      const { read, write } = GALAXY_MEASURES[name];
      const made = invented('Sb');
      const redone = write!(made, read(made)! * 1.2);
      expect(redone.maps.curves).toEqual(redone.arms);
      const measured = write!(galaxy, read(galaxy)! * 1.2);
      expect(measured.maps).toBe(galaxy.maps);
    },
  );
});
