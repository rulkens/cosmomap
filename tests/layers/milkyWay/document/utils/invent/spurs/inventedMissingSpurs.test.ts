/** Risk: generating spurs keeps adding, crosses what is drawn, or puts one off its arm. */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../../../src/@types/galaxy/GalaxyArmCurve';
import { inventedMissingSpurs } from '../../../../../../../src/layers/milkyWay/document/utils/invent/spurs/inventedMissingSpurs';
import { inventedSpur } from '../../../../../../../src/layers/milkyWay/document/utils/invent/spurs/inventedSpur';
import { nearestOnCurve } from '../../../../../../../src/utils/galaxy/structure/curves/nearestOnCurve';

/** A two-armed spiral at a steady 15 degrees. */
const arms: GalaxyArmCurve[] = [0, Math.PI].map((from, k) => ({
  id: `arm-${k + 1}`,
  kind: 'arm',
  parent: null,
  look: null,
  significance: 1,
  nodes: Array.from({ length: 16 }, (_, i) => ({
    angle: from + i * 0.35,
    radius: 0.15 * Math.exp(i * 0.35 * Math.tan(Math.PI / 12)),
    width: 0.05,
    contrast: 0.5,
  })),
}));

const added = (all: readonly GalaxyArmCurve[], armId: string | null) => [
  ...all,
  ...inventedMissingSpurs(all, armId).map(
    ({ parent, nodes }, i): GalaxyArmCurve => ({
      ...all[0]!,
      id: `new-${all.length}-${i}`,
      kind: 'spur',
      parent,
      nodes,
    }),
  ),
];

describe('inventedMissingSpurs', () => {
  it('a second top-up adds nothing', () => {
    const once = added(arms, null);
    expect(once.length).toBeGreaterThan(arms.length);
    expect(inventedMissingSpurs(once, null)).toEqual([]);
  });

  it('starts every spur on the arm it names, and only the arm asked for', () => {
    const seeds = inventedMissingSpurs(arms, 'arm-2');
    expect(seeds.length).toBeGreaterThan(0);
    for (const { parent, nodes } of seeds) {
      expect(parent).toBe('arm-2');
      const on = nearestOnCurve(arms[1]!.nodes, nodes[0]!);
      expect(on.radius).toBeCloseTo(nodes[0]!.radius, 2);
    }
  });
});

describe('inventedSpur', () => {
  it('leaves outwards, ahead of the way the arm winds', () => {
    const root = arms[0]!.nodes[6]!;
    const nodes = inventedSpur(arms, arms[0]!, root);
    expect(nodes[0]).toMatchObject({ angle: root.angle, radius: root.radius });
    expect(nodes.at(-1)!.radius).toBeGreaterThan(root.radius);
    expect(nodes.at(-1)!.angle).toBeGreaterThan(root.angle);
  });
});
