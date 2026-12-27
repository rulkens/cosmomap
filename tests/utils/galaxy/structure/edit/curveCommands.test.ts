/** Risk: an edit takes, moves or renames something other than what is picked. */
import { describe, expect, it } from 'vitest';
import { arm, editorOn, picked, RULES, spur } from './editorOn';

const [one, two] = [arm('arm-1'), arm('arm-2', Math.PI)];

describe('curve commands', () => {
  it('delete takes the held point and holds its neighbour', () => {
    const editor = editorOn([one], {}, { pick: picked('arm-1', 3) });
    editor.run({ type: 'delete' });
    expect(editor.curve('arm-1').nodes).toEqual(one.nodes.slice(0, 3));
    expect(editor.editing.pick).toEqual(picked('arm-1', 2));
  });

  it('a held point on a curve of two never falls through to deleting the curve', () => {
    const short = arm('arm-1', 0, 2);
    const editor = editorOn([short], {}, { pick: picked('arm-1', 1) });
    const { drawing } = editor;
    editor.run({ type: 'delete' });
    expect(editor.drawing).toBe(drawing);
  });

  it('delete with no point takes the curve; its spurs stay without a parent', () => {
    const editor = editorOn([one, spur('spur-1', one)], {}, { pick: picked('arm-1') });
    editor.run({ type: 'delete' });
    expect(editor.drawing.arms.map((c) => [c.id, c.parent])).toEqual([['spur-1', null]]);
    expect(editor.editing.pick).toBeNull();
  });

  it('spursFollow moves a spur with a moved point, and leaves it when false', () => {
    const child = spur('spur-1', one);
    const to = { angle: one.nodes[1]!.angle, radius: one.nodes[1]!.radius * 1.3 };
    for (const spursFollow of [true, false]) {
      const editor = editorOn([one, child], { spursFollow }, { pick: picked('arm-1', 1) });
      editor.run({ type: 'movePoint', to });
      const root = editor.curve('spur-1').nodes[0]!;
      expect(root.radius).toBeCloseTo(spursFollow ? to.radius : child.nodes[0]!.radius, 3);
    }
  });

  it('a scale of width takes the held point, else every point', () => {
    const editor = editorOn([one], {}, { pick: picked('arm-1', 1) });
    editor.run({ type: 'scaleWidth', factor: 2 });
    expect(editor.curve('arm-1').nodes.map((n) => n.width)).toEqual([0.05, 0.1, 0.05, 0.05]);
    editor.run({ type: 'press', pick: picked('arm-1') }, { type: 'scaleWidth', factor: 2 });
    expect(editor.curve('arm-1').nodes.map((n) => n.width)).toEqual([0.1, 0.2, 0.1, 0.1]);
  });

  it('a join keeps the held curve picked', () => {
    for (const [held, hit] of [
      ['arm-1', 'arm-2'],
      ['arm-2', 'arm-1'],
    ] as const) {
      const editor = editorOn([one, two], {}, { pick: picked(held) });
      editor.run({ type: 'tool', tool: 'join' }, { type: 'press', pick: picked(hit) });
      expect(editor.drawing.arms.map((c) => c.id)).toEqual([held]);
      expect(editor.editing).toMatchObject({ pick: picked(held), tool: 'select' });
      expect(editor.recut).toEqual({ type: 'join', keep: held, other: hit });
    }
  });

  it('splitting or joining reuses no id in mapCurveIds, and names what it did in recut', () => {
    const editor = editorOn([one], { mapCurveIds: ['arm-2'] }, { pick: picked('arm-1', 2) });
    editor.run({ type: 'split' });
    expect(editor.recut).toEqual({ type: 'split', id: 'arm-1', node: 2, outer: 'arm-3' });
    expect(editor.drawing.arms.map((c) => c.id)).toEqual(['arm-1', 'arm-3']);
  });

  it('makes a spur of the curve whose parent is picked second, never a loop', () => {
    const editor = editorOn([one, two], {}, { pick: picked('arm-2') });
    editor.run({ type: 'parent' }, { type: 'press', pick: picked('arm-1') });
    expect(editor.curve('arm-2')).toMatchObject({ kind: 'spur', parent: 'arm-1' });
    const { drawing } = editor;
    editor.run(
      { type: 'press', pick: picked('arm-1') },
      { type: 'parent' },
      { type: 'press', pick: picked('arm-2') },
    );
    expect(editor.drawing).toBe(drawing);
  });

  it('a copy’s look is a map curve or null', () => {
    for (const [mapCurveIds, look] of [
      [['arm-1'], 'arm-1'],
      [[], null],
    ] as const) {
      const editor = editorOn([one], { mapCurveIds });
      editor.run({ type: 'addArm' });
      expect(editor.drawing.arms[1]!.look).toBe(look);
    }
  });

  it('add arm copies the picked arm, else the strongest, into the widest gap, and picks it', () => {
    const strong = {
      ...two,
      nodes: two.nodes.map((n) => ({ ...n, angle: n.angle - 2, contrast: 0.9 })),
    };
    const editor = editorOn([one, strong]);
    editor.run({ type: 'addArm' });
    const copy = editor.drawing.arms[2]!;
    expect(editor.editing.pick).toEqual(picked(copy.id));
    expect(copy.nodes[0]!.contrast).toBe(0.9);
    // The wider gap lies opposite the middle of the two arms.
    expect(Math.cos(copy.nodes[0]!.angle - (strong.nodes[0]!.angle / 2 + Math.PI))).toBeCloseTo(1);
    const chosen = editorOn([one, strong], {}, { pick: picked('arm-1') });
    chosen.run({ type: 'addArm' });
    expect(chosen.drawing.arms[2]!.nodes[0]!.contrast).toBe(0.5);
  });

  it('a command that changes nothing returns the same drawing object', () => {
    const editor = editorOn([one], {}, { pick: picked('arm-1', 0) });
    const { drawing } = editor;
    editor.run(
      { type: 'movePoint', to: one.nodes[0]! },
      { type: 'split' },
      { type: 'finishDraft' },
      { type: 'stepCurve', by: 1 },
      { type: 'moveArm', from: one.nodes[0]!, to: one.nodes[0]! },
      { type: 'releaseOutline' },
      { type: 'generateSpurs' },
    );
    expect(editor.drawing).toBe(drawing);
  });

  it('an untouched curve keeps its identity', () => {
    const editor = editorOn([one, two], {}, { pick: picked('arm-1', 1) });
    editor.run({ type: 'movePoint', to: { angle: 1, radius: 0.5 } });
    expect(editor.drawing.arms[1]).toBe(two);
  });

  it('add spur leaves the held point outwards and ahead, and is picked', () => {
    const editor = editorOn([one], {}, { pick: picked('arm-1', 2) });
    editor.run({ type: 'addSpur' });
    const added = editor.drawing.arms[1]!;
    expect(added).toMatchObject({ kind: 'spur', parent: 'arm-1' });
    expect(added.nodes[0]).toBe(one.nodes[2]);
    expect(editor.editing.pick).toEqual(picked(added.id));
  });

  it('with no point held it takes the longest stretch without spurs', () => {
    const long = arm('arm-1', 0, 8);
    const editor = editorOn([long, spur('spur-1', long, 1)], {}, { pick: picked('arm-1') });
    editor.run({ type: 'addSpur' });
    const root = editor.drawing.arms[2]!.nodes[0]!;
    // Between the spur near the inner end and the outer end.
    expect(root.radius).toBeGreaterThan(long.nodes[3]!.radius);
    expect(root.radius).toBeLessThan(long.nodes[6]!.radius);
  });

  it('generate adds only what is missing and changes no spur there', () => {
    const child = spur('spur-1', one);
    const missing = (arms: readonly { parent: string | null }[]) =>
      arms.filter((c) => c.parent === 'arm-1').length < 2
        ? [{ parent: 'arm-1', nodes: spur('x', one, 2).nodes }]
        : [];
    const editor = editorOn([one, child], { spurs: { ...RULES.spurs, missing } });
    editor.run({ type: 'generateSpurs' });
    expect(editor.drawing.arms[1]).toBe(child);
    expect(editor.drawing.arms[2]).toMatchObject({ id: 'spur-2', parent: 'arm-1' });
    const { drawing } = editor;
    editor.run({ type: 'generateSpurs' });
    expect(editor.drawing).toBe(drawing);
  });

  it('a width limit holds the whole curve back, so its profile stays', () => {
    const nodes = one.nodes.map((n, i) => ({ ...n, width: 0.05 * (i + 1) }));
    for (const command of [
      { type: 'scaleWidth', factor: 3 },
      { type: 'setMeanWidth', width: 1 },
      { type: 'scaleWidth', factor: 0.001 },
    ] as const) {
      const editor = editorOn([{ ...one, nodes }], {}, { pick: picked('arm-1') });
      editor.run(command);
      const widths = editor.curve('arm-1').nodes.map((n) => n.width);
      expect(widths.map((w) => w / widths[0]!)).toEqual([1, 2, 3, 4].map((r) => expect.closeTo(r)));
      expect(widths).not.toEqual(nodes.map((n) => n.width));
    }
  });

  it('joining a spur of a spur to the arm it descends from makes no loop', () => {
    const child = spur('spur-1', one);
    const grandchild = spur('spur-2', child, 0);
    const editor = editorOn([one, child, grandchild], {}, { pick: picked('spur-2') });
    editor.run({ type: 'tool', tool: 'join' }, { type: 'press', pick: picked('arm-1') });
    expect(editor.curve('spur-2').parent).toBeNull();
    expect(editor.curve('spur-1').parent).toBe('spur-2');
  });
});
