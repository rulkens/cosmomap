/** Risk: one key does two things, a hidden drawing is edited, or a trace key stops working. */
import { describe, expect, it } from 'vitest';
import type { StructureEditing } from '../../../../../tools/galaxy-editor/@types/StructureEditing';
import type { StructureEnv } from '../../../../../tools/galaxy-editor/@types/StructureEnv';
import { actionForKey } from '../../../../../tools/galaxy-editor/components/StructureToolbar/utils/actionForKey';
import { keyHelpRows } from '../../../../../tools/galaxy-editor/components/StructureToolbar/utils/keyHelpRows';
import { STRUCTURE_ACTIONS } from '../../../../../tools/galaxy-editor/components/StructureToolbar/data/structureActions.constant';
import { arm, IDLE, picked, RULES } from '../../edit/editorOn';

const env = (editing: Partial<StructureEditing> = {}, more: Partial<StructureEnv> = {}) => ({
  drawing: { arms: [arm('arm-1'), arm('arm-2', Math.PI)], centre: [] },
  editing: { ...IDLE, ...editing },
  canUndo: true,
  canRedo: true,
  hidden: false,
  cursor: { angle: 0.6, radius: 0.25 },
  // Screen px are disc units times 100.
  projection: {
    wrap: null,
    toScreen: (angle: number, radius: number) =>
      [100 * radius * Math.cos(angle), 100 * radius * Math.sin(angle)] as const,
    fromScreen: (x: number, y: number) => ({
      angle: Math.atan2(y, x),
      radius: Math.hypot(x, y) / 100,
    }),
  },
  rules: RULES,
  ...more,
});

/** What pressing `key` asks for in `at`, or null where the key is dead. */
function press(at: StructureEnv, key: string) {
  const parts = key.split('+');
  const action = actionForKey(STRUCTURE_ACTIONS, {
    key: parts.at(-1)!,
    metaKey: parts.includes('mod'),
    ctrlKey: false,
    shiftKey: parts.includes('shift'),
    altKey: false,
  });
  return action?.enabled(at) ? action.run(at) : null;
}

describe('structure actions', () => {
  it('no two actions share a key', () => {
    const keys = STRUCTURE_ACTIONS.flatMap((a) => a.keys);
    expect(keys).toHaveLength(new Set(keys).size);
  });

  it('a hidden structure leaves only hide, undo, redo and face-on enabled', () => {
    const at = env({ pick: picked('arm-1', 1) }, { hidden: true });
    expect(STRUCTURE_ACTIONS.filter((a) => a.enabled(at)).map((a) => a.id)).toEqual([
      'undo',
      'redo',
      'hide',
      'faceOn',
    ]);
  });

  it('undo with a draft drops a point, not an edit', () => {
    const at = env({ tool: 'draw', draft: [{ angle: 0, radius: 0.3 }] }, { canUndo: false });
    expect(press(at, 'mod+z')).toEqual({ type: 'dropDraftPoint' });
    expect(press(env(), 'mod+z')).toEqual({ type: 'undo' });
  });

  it('Esc with nothing picked asks to leave', () => {
    expect(press(env(), 'Escape')).toEqual({ type: 'leave' });
    expect(press(env({ pick: picked('arm-1') }), 'Escape')).toEqual({ type: 'stepBack' });
  });

  it('arrows nudge a held point, the arm under move, and step curves otherwise', () => {
    expect(press(env({ pick: picked('arm-1', 1) }), 'ArrowRight')).toMatchObject({
      type: 'movePoint',
    });
    expect(press(env({ pick: picked('arm-1'), tool: 'move' }), 'shift+ArrowUp')).toMatchObject({
      type: 'moveArm',
    });
    expect(press(env({ pick: picked('arm-1') }), 'ArrowDown')).toEqual({
      type: 'stepCurve',
      by: 1,
    });
    expect(press(env({ pick: picked('arm-1') }), 'ArrowLeft')).toBeNull();
  });

  it('every key of the old trace list has an action or is one of its view keys', () => {
    const old = [
      ...['a', 'Enter', 'l', 'Delete', 'Backspace', 's', 'o', 't', 'q', '-', '=', 'r', 'j', 'k'],
      ...['Escape', 'mod+z', 'mod+shift+z', 'f', 'Tab'],
      ...['ArrowUp', 'ArrowDown'],
    ];
    // Dust, coverage, wipe, seam, polar view, disc drawing, zoom, galaxies and the help itself.
    const views = ['c', 'b', 'h', 'u', 'i', 'd', 'v', 'w', '[', ']', 'e', 'y', 'z', 'n', 'p', '?'];
    const taken = new Set(STRUCTURE_ACTIONS.flatMap((a) => a.keys));
    expect(old.filter((key) => !taken.has(key.toLowerCase()))).toEqual([]);
    expect(views.filter((key) => taken.has(key))).toEqual([]);
  });

  it('lists the Shift drag, and spur generation only where the tool invents spurs', () => {
    const rows = (at: StructureEnv) => keyHelpRows(STRUCTURE_ACTIONS, at).map((row) => row[0]);
    expect(rows(env())).toContain('⇧ drag line');
    expect(rows(env())).not.toContain('g');
    const inventing = env(
      {},
      { rules: { ...RULES, spurs: { ...RULES.spurs, missing: () => [] } } },
    );
    expect(rows(inventing)).toContain('g');
  });

  it('offers no spur where there is no room for one', () => {
    const rules = { ...RULES, spurs: { ...RULES.spurs, one: () => [] } };
    expect(press(env({ pick: picked('arm-1') }), 'shift+s')).toEqual({ type: 'addSpur' });
    expect(press(env({ pick: picked('arm-1') }, { rules }), 'shift+s')).toBeNull();
  });
});
