/** Risk: a centre handle resizes or renames the other outline. */
import { describe, expect, it } from 'vitest';
import { centreParts } from '../../../../../src/utils/galaxy/structure/centreParts';
import { editorOn } from './editorOn';

const add = { type: 'addOrStepOutline' } as const;
const pull = (part: 'bar' | 'bulge', handle: 'a' | 'b', radius: number) =>
  ({ type: 'setOutline', part, handle, to: { angle: 0.4, radius } }) as const;

describe('outline commands', () => {
  it('addOrStepOutline adds what is missing, then steps between the two', () => {
    const editor = editorOn([]);
    const part = () => editor.editing.pick;
    editor.run(add);
    expect(part()).toEqual({ type: 'outline', part: 'bulge' });
    editor.run(add);
    expect(part()).toEqual({ type: 'outline', part: 'bar' });
    const { drawing } = editor;
    editor.run(add);
    expect(part()).toEqual({ type: 'outline', part: 'bulge' });
    editor.run(add);
    expect(part()).toEqual({ type: 'outline', part: 'bar' });
    expect(editor.drawing).toBe(drawing);
    expect(drawing.centre).toHaveLength(2);
  });

  it('a squeeze to a bar keeps the pick on it', () => {
    const editor = editorOn([]);
    editor.run(add, pull('bulge', 'b', 0.05));
    expect(editor.editing.pick).toEqual({ type: 'outline', part: 'bar' });
  });

  it('the axes swap only on release', () => {
    const editor = editorOn([]);
    editor.run(add, pull('bulge', 'a', 0.05));
    expect(editor.drawing.centre[0]).toMatchObject({ a: 0.05, b: 0.16, angle: 0.4 });
    editor.run({ type: 'releaseOutline' });
    expect(editor.drawing.centre[0]).toMatchObject({ a: 0.16, b: 0.05 });
    expect(centreParts(editor.drawing.centre).bar).toBe(editor.drawing.centre[0]);
  });

  it('keeps a half-axis inside the rules', () => {
    const editor = editorOn([]);
    editor.run(add, pull('bulge', 'a', 4));
    expect(editor.drawing.centre[0]!.a).toBe(1);
  });

  it('delete takes the picked outline', () => {
    const editor = editorOn([]);
    editor.run(add, add, { type: 'delete' });
    expect(centreParts(editor.drawing.centre)).toEqual({ bulge: editor.drawing.centre[0] });
    expect(editor.editing.pick).toBeNull();
  });
});
