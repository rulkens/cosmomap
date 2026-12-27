/** Risk: a whole-arm drag bends the arm, loses its spurs or jumps a turn. */
import { describe, expect, it } from 'vitest';
import { arm, editorOn, picked, spur } from './editorOn';

const one = arm('arm-1');
const child = spur('spur-1', one);
const from = { angle: 0, radius: 0.2 };

const moved = (to: { angle: number; radius: number }, start = from) => {
  const editor = editorOn([one, child], {}, { pick: picked('arm-1') });
  editor.run({ type: 'moveArm', from: start, to });
  return editor;
};

describe('moveArm', () => {
  it('a moved arm keeps its pitch and widths', () => {
    const next = moved({ angle: 0.4, radius: 0.3 }).curve('arm-1');
    next.nodes.forEach((n, i) => {
      expect(n.angle - one.nodes[i]!.angle).toBeCloseTo(0.4);
      expect(n.radius / one.nodes[i]!.radius).toBeCloseTo(1.5);
      expect(n.width).toBe(one.nodes[i]!.width);
    });
  });

  it('its spurs move by the same turn and scale', () => {
    const next = moved({ angle: 0.4, radius: 0.3 }).curve('spur-1');
    expect(next.nodes[1]!.angle).toBeCloseTo(child.nodes[1]!.angle + 0.4);
    expect(next.nodes[1]!.radius).toBeCloseTo(child.nodes[1]!.radius * 1.5);
  });

  it('a move past the radius limit stops as one, not point by point', () => {
    const editor = moved({ angle: 0, radius: 5 });
    const all = editor.drawing.arms.flatMap((c) => c.nodes);
    expect(Math.max(...all.map((n) => n.radius))).toBeCloseTo(1);
    const next = editor.curve('arm-1').nodes;
    expect(next[3]!.radius / next[0]!.radius).toBeCloseTo(1.2 ** 3);
  });

  it('a spur moved whole stays on its parent when spurs follow', () => {
    const editor = editorOn([one, child], {}, { pick: picked('spur-1') });
    editor.run({ type: 'moveArm', from: child.nodes[0]!, to: { angle: 1.4, radius: 0.6 } });
    const root = editor.curve('spur-1').nodes[0]!;
    // The parent's radius at any angle is 0.2 * 1.2^(2 angle).
    expect(root.radius).toBeCloseTo(0.2 * 1.2 ** (2 * root.angle), 2);
    expect(editor.curve('arm-1')).toBe(one);
  });

  it('a drag across the ±π line does not jump', () => {
    const next = moved(
      { angle: -Math.PI + 0.05, radius: 0.2 },
      { angle: Math.PI - 0.05, radius: 0.2 },
    );
    expect(next.curve('arm-1').nodes[0]!.angle).toBeCloseTo(0.1);
  });
});
