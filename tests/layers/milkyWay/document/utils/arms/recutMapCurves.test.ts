import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { Galaxy } from '../../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { moveCurvePoint } from '../../../../../../src/utils/galaxy/structure/curves/moveCurvePoint';
import { recutMapCurves } from '../../../../../../src/layers/milkyWay/document/utils/arms/recutMapCurves';
import { joinCurves } from '../../../../../../src/utils/galaxy/structure/curves/joinCurves';
import { splitCurve } from '../../../../../../src/utils/galaxy/structure/curves/splitCurve';
import { changedStretches } from '../../../../../../src/layers/milkyWay/field/mapModel/redraw/utils/changedStretches';

const arm: GalaxyArmCurve = {
  id: 'arm-1',
  look: null,
  kind: 'arm',
  parent: null,
  significance: 1,
  nodes: [0, 1, 2, 3, 4].map((i) => ({
    angle: i / 2,
    radius: 0.2 + i / 10,
    width: 0.05,
    contrast: 1,
  })),
};
const galaxy = { arms: [arm], maps: { curves: [arm] } } as unknown as Galaxy;

const split = (from: Galaxy) =>
  recutMapCurves(from, { type: 'split', id: 'arm-1', node: 2, outer: 'arm-2' });

describe('recutMapCurves', () => {
  it('leaves an unedited galaxy with nothing to redraw', () => {
    const arms = splitCurve(galaxy.arms, 'arm-1', 2, 'arm-2');
    expect(changedStretches(split(galaxy), arms)).toEqual([]);
  });

  it('cuts the drawn curve where the moved point came from', () => {
    const moved = moveCurvePoint(galaxy.arms, 'arm-1', 2, { angle: 1.1, radius: 0.45 });
    const [inner, outer] = split({ ...galaxy, arms: moved });
    expect(inner!.nodes.at(-1)!.radius).toBeCloseTo(0.4, 1);
    expect(outer!.nodes[0]).toEqual(inner!.nodes.at(-1));
    expect(outer!.nodes.at(-1)).toEqual(arm.nodes.at(-1));
  });

  it('a join keeps both stretches of light', () => {
    const arms = splitCurve(galaxy.arms, 'arm-1', 2, 'arm-2');
    const apart = { arms, maps: { curves: arms } } as unknown as Galaxy;
    const curves = recutMapCurves(apart, { type: 'join', keep: 'arm-1', other: 'arm-2' });
    expect(curves.map((c) => c.id)).toEqual(['arm-1']);
    expect(changedStretches(curves, joinCurves(arms, 'arm-1', 'arm-2'))).toEqual([]);
  });
});
