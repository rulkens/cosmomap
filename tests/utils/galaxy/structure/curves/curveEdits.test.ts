/**
 * Risk: an edit tears a spur off its arm, shifts one that should stay, or jumps a turn; a removal
 * leaves spurs pointing at the wrong arm.
 */
import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import { copyCurve } from '../../../../../src/utils/galaxy/structure/curves/copyCurve';
import { joinCurves } from '../../../../../src/utils/galaxy/structure/curves/joinCurves';
import { splitCurve } from '../../../../../src/utils/galaxy/structure/curves/splitCurve';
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

describe('curve edits', () => {
  it('a point added to an arm leaves its spurs where they are', () => {
    const parent = arm('arm-1', 0);
    const curves = [parent, spur(parent)];
    const after = reshapeCurve(curves, 'arm-1', insertNode(parent.nodes, 10.5));
    after[1]!.nodes.forEach((node, i) => {
      expect(node.angle).toBeCloseTo(curves[1]!.nodes[i]!.angle, 3);
      expect(node.radius).toBeCloseTo(curves[1]!.nodes[i]!.radius, 3);
    });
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
