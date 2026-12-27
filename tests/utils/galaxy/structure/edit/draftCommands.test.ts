/** Risk: a drawn curve comes out wrong, or one Esc loses more than the last thing done. */
import { describe, expect, it } from 'vitest';
import { nearestOnCurve } from '../../../../../src/utils/galaxy/structure/curves/nearestOnCurve';
import { arm, editorOn, picked } from './editorOn';

const one = arm('arm-1');
const at = (angle: number, radius: number, on: string | null = null) =>
  ({ type: 'draftPoint', at: { angle, radius }, on }) as const;
const draw = { type: 'tool', tool: 'draw' } as const;

describe('draft commands', () => {
  it('two points finish a curve with the rules’ width, contrast and look', () => {
    const editor = editorOn([one], { newArm: { width: 0.07, contrast: 0.8, look: 'arm-1' } });
    editor.run(draw, at(3, 0.3), at(3.5, 0.4), { type: 'finishDraft' });
    const added = editor.drawing.arms[1]!;
    expect(added).toMatchObject({ id: 'arm-2', kind: 'arm', parent: null, look: 'arm-1' });
    expect(added.nodes.map((n) => [n.angle, n.radius, n.width, n.contrast])).toEqual([
      [3, 0.3, 0.07, 0.8],
      [3.5, 0.4, 0.07, 0.8],
    ]);
    expect(editor.editing).toMatchObject({ tool: 'select', draft: [], pick: picked('arm-2') });
  });

  it('a draft begun on an arm finishes as its spur, the first point on the line', () => {
    const editor = editorOn([one]);
    editor.run(draw, at(0.7, 0.27, 'arm-1'), at(1.4, 0.5), { type: 'finishDraft' });
    const added = editor.drawing.arms[1]!;
    expect(added).toMatchObject({ id: 'spur-1', kind: 'spur', parent: 'arm-1' });
    const root = added.nodes[0]!;
    expect(root.radius).toBeCloseTo(nearestOnCurve(one.nodes, root).radius, 3);
    expect(root.radius).not.toBe(0.27);
  });

  it('one point does not', () => {
    const editor = editorOn([one]);
    const { drawing } = editor;
    editor.run(draw, at(3, 0.3), { type: 'finishDraft' });
    expect(editor.drawing).toBe(drawing);
    expect(editor.editing.draft).toHaveLength(1);
  });

  it('a point drafted past the radius limit lands on it', () => {
    const editor = editorOn([]);
    editor.run(draw, at(0, 3), at(1, 0.001));
    expect(editor.editing.draft.map((m) => m.radius)).toEqual([1, 0.02]);
  });

  it('delete drops the last draft point', () => {
    const editor = editorOn([one]);
    editor.run(draw, at(3, 0.3), at(3.5, 0.4), { type: 'delete' });
    expect(editor.editing.draft).toHaveLength(1);
    expect(editor.drawing.arms).toHaveLength(1);
  });

  it('stepBack goes draft, pending tool, point, curve, one a press', () => {
    const editor = editorOn([one]);
    const esc = { type: 'stepBack' } as const;
    editor.run(draw, at(3, 0.3), esc);
    expect(editor.editing).toMatchObject({ tool: 'select', draft: [] });
    editor.run({ type: 'press', pick: picked('arm-1', 2) }, { type: 'tool', tool: 'join' }, esc);
    expect(editor.editing).toMatchObject({ tool: 'select', pick: picked('arm-1', 2) });
    editor.run(esc);
    expect(editor.editing.pick).toEqual(picked('arm-1'));
    editor.run(esc);
    expect(editor.editing.pick).toBeNull();
    const idle = editor.editing;
    editor.run(esc);
    expect(editor.editing).toBe(idle);
  });

  it('keeps the draft when a curve is pressed in the list, or a bulge is asked for', () => {
    const draft = [{ angle: 0, radius: 0.3 }];
    const editor = editorOn([arm('arm-1')], {}, { tool: 'draw', draft, draftParent: 'arm-1' });
    editor.run({ type: 'press', pick: picked('arm-1') }, { type: 'addOrStepOutline' });
    expect(editor.editing).toMatchObject({ tool: 'draw', draft, draftParent: 'arm-1' });
    expect(editor.drawing.centre).toHaveLength(1);
  });
});
