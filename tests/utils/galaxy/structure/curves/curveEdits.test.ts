/**
 * Risk: an edit tears a spur off its arm, shifts one that should stay, or jumps a turn; a removal
 * leaves spurs pointing at the wrong arm.
 */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import { copyCurve } from '../../../../../src/utils/galaxy/structure/curves/copyCurve';
import { joinCurves } from '../../../../../src/utils/galaxy/structure/curves/joinCurves';
import { splitCurve } from '../../../../../src/utils/galaxy/structure/curves/splitCurve';
import { moveCurvePoint } from '../../../../../src/utils/galaxy/structure/curves/moveCurvePoint';
import { nearestOnCurve } from '../../../../../src/utils/galaxy/structure/curves/nearestOnCurve';
import { insertNode } from '../../../../../src/utils/galaxy/structure/curves/nodes/insertNode';
import { removeCurve } from '../../../../../src/utils/galaxy/structure/curves/removeCurve';
import { reshapeCurve } from '../../../../../src/utils/galaxy/structure/curves/reshapeCurve';

const WINDING = 2.5;

const arm = (id: string, start: number): GalaxyArmCurve => ({
  id,
  look: null,
  kind: 'arm',
  parent: null,
  significance: 1,
  nodes: Array.from({ length: 48 }, (_, i) => {
    const radius = 0.15 * (0.9 / 0.15) ** (i / 47);
    return { angle: start + WINDING * Math.log(radius), radius, width: 0.05, contrast: 1 };
  }),
});

/** A spur leaving `parent` at its node 20, outwards at a steeper pitch. */
const spur = (parent: GalaxyArmCurve): GalaxyArmCurve => {
  const root = parent.nodes[20]!;
  return {
    ...parent,
    id: 'spur-1',
    kind: 'spur',
    parent: parent.id,
    nodes: Array.from({ length: 12 }, (_, i) => ({
      ...root,
      angle: root.angle + 0.02 * i,
      radius: root.radius * Math.exp(0.04 * i),
    })),
  };
};

const turned = (arms: readonly GalaxyArmCurve[], id: string, i: number, by: number) => {
  const from = arms.find((curve) => curve.id === id)!.nodes[i]!;
  return moveCurvePoint(arms, id, i, { angle: from.angle + by, radius: from.radius });
};

/** How far a spur's first point sits from its parent's line. */
const off = (parent: GalaxyArmCurve, child: GalaxyArmCurve): number => {
  const root = child.nodes[0]!;
  const on = nearestOnCurve(parent.nodes, root);
  return Math.hypot(
    on.radius * Math.cos(on.angle) - root.radius * Math.cos(root.angle),
    on.radius * Math.sin(on.angle) - root.radius * Math.sin(root.angle),
  );
};

describe('curve edits', () => {
  it('a drag moves the one point', () => {
    const before = [arm('arm-1', 0)];
    const after = turned(before, 'arm-1', 30, 0.3);
    after[0]!.nodes.forEach((node, i) => {
      if (i !== 30) expect(node).toBe(before[0]!.nodes[i]);
    });
    expect(after[0]!.nodes[30]!.angle - before[0]!.nodes[30]!.angle).toBeCloseTo(0.3, 9);
  });

  it('a spur follows its arm', () => {
    const parent = arm('arm-1', 0);
    const before = [parent, spur(parent)];
    const [moved, child] = turned(before, 'arm-1', 20, 0.3);
    expect(off(moved!, child!)).toBeLessThan(0.002);
    const root = child!.nodes[0]!;
    expect(root.angle).not.toBeCloseTo(before[1]!.nodes[0]!.angle, 2);
    child!.nodes.forEach((node, i) => {
      expect(node.angle - root.angle).toBeCloseTo(0.02 * i, 9);
      expect(Math.log(node.radius / root.radius)).toBeCloseTo(0.04 * i, 9);
    });
  });

  it('a point added to an arm leaves its spurs where they are', () => {
    const parent = arm('arm-1', 0);
    const curves = [parent, spur(parent)];
    const after = reshapeCurve(curves, 'arm-1', insertNode(parent.nodes, 10.5));
    after[1]!.nodes.forEach((node, i) => {
      expect(node.angle).toBeCloseTo(curves[1]!.nodes[i]!.angle, 3);
      expect(node.radius).toBeCloseTo(curves[1]!.nodes[i]!.radius, 3);
    });
  });

  it('a spur cannot be pulled off its arm', () => {
    const parent = arm('arm-1', 0);
    const [, child] = moveCurvePoint([parent, spur(parent)], 'spur-1', 0, {
      angle: parent.nodes[24]!.angle + 0.5,
      radius: parent.nodes[24]!.radius,
    });
    expect(off(parent, child!)).toBeLessThan(0.002);
  });

  it('a drag across the ±π line does not jump', () => {
    const before = [arm('arm-1', 0)];
    const from = before[0]!.nodes[20]!;
    const wrapped = Math.atan2(Math.sin(from.angle + 3.3), Math.cos(from.angle + 3.3));
    const near = moveCurvePoint(before, 'arm-1', 20, { angle: wrapped - 3, radius: from.radius });
    expect(near[0]!.nodes[20]!.angle - from.angle).toBeCloseTo(0.3, 9);
  });

  const short = (id: string, angles: number[], parent: string | null = null): GalaxyArmCurve => ({
    id,
    look: null,
    kind: parent === null ? 'arm' : 'spur',
    parent,
    significance: 1,
    nodes: angles.map((angle) => ({ angle, radius: 0.2 + angle / 20, width: 0.05, contrast: 1 })),
  });

  it('splits at a point, which both halves get for their own, and hands each its spurs', () => {
    const arms = [
      short('arm-1', [0, 1, 2, 3]),
      short('spur-1', [0.5, 0.7], 'arm-1'),
      short('spur-2', [2.5, 2.7], 'arm-1'),
    ];
    const out = splitCurve(arms, 'arm-1', 2);
    expect(out.map((c) => [c.id, c.parent, c.nodes.map((n) => n.angle)])).toEqual([
      ['arm-1', null, [0, 1, 2]],
      ['spur-1', 'arm-1', [0.5, 0.7]],
      ['spur-2', 'arm-2', [2.5, 2.7]],
      ['arm-2', null, [2, 3]],
    ]);
    const moved = moveCurvePoint(out, 'arm-2', 0, { angle: 2.2, radius: 0.4 });
    expect(moved[0]!.nodes[2]).toBe(out[0]!.nodes[2]);
    expect(splitCurve(arms, 'arm-1', 0)).toBe(arms);
  });

  it('joins the near ends, on one turn, and moves the spurs over', () => {
    const turn = 2 * Math.PI;
    const second = short('arm-2', [2.2, 3]);
    const unwrapped = {
      ...second,
      nodes: second.nodes.map((n) => ({ ...n, angle: n.angle + turn })),
    };
    const arms = [short('arm-1', [0, 2]), unwrapped, short('spur-1', [2.5, 3], 'arm-2')];
    const out = joinCurves(arms, 'arm-1', 'arm-2');
    expect(out[0]!.nodes.map((n) => +n.angle.toFixed(3))).toEqual([0, 2, 2.2, 3]);
    expect(out[1]!.parent).toBe('arm-1');
  });

  it('removing an arm keeps its spurs, parentless, and the other links', () => {
    const [a, b] = [arm('arm-1', 0), arm('arm-2', Math.PI)];
    const curves = [a, b, spur(b)];
    expect(removeCurve(curves, 'arm-1')[1]!.parent).toBe('arm-2');
    const left = removeCurve(curves, 'arm-2');
    expect(left.map((c) => [c.id, c.parent])).toEqual([
      ['arm-1', null],
      ['spur-1', null],
    ]);
  });

  it('a copy lands in the widest gap', () => {
    // Arms at one radius range, 90 degrees apart.
    const arms = [arm('arm-1', 0), arm('arm-2', Math.PI / 2)];
    const all = copyCurve(arms, 'arm-1');
    const copy = all[2]!;
    const turn = copy.nodes[0]!.angle - arms[0]!.nodes[0]!.angle;
    expect(Math.cos(turn)).toBeCloseTo(Math.cos((5 * Math.PI) / 4), 6);
    expect(Math.sin(turn)).toBeCloseTo(Math.sin((5 * Math.PI) / 4), 6);
    expect(copy.look).toBe('arm-1');
    const again = copyCurve(all, copy.id)[3]!;
    expect([again.look, again.id]).not.toEqual([copy.id, copy.id]);
    expect(again.look).toBe('arm-1');
  });
});
