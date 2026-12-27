/** Risk: after undo the keys act on something that is no longer drawn. */
import { describe, expect, it } from 'vitest';
import { pruneEditing } from '../../../../../src/utils/galaxy/structure/edit/pruneEditing';
import { arm, IDLE, picked } from './editorOn';

describe('pruneEditing', () => {
  it('prune drops a pick, point or hover that undo took away', () => {
    const drawing = { arms: [arm('arm-1')], centre: [] };
    const held = { ...IDLE, tool: 'join', pick: picked('arm-2', 1), hover: 'arm-2' } as const;
    expect(pruneEditing(drawing, held)).toMatchObject({ pick: null, hover: null, tool: 'select' });
    expect(pruneEditing(drawing, { ...IDLE, pick: picked('arm-1', 9) }).pick).toEqual(
      picked('arm-1'),
    );
    expect(pruneEditing(drawing, { ...IDLE, pick: { type: 'outline', part: 'bar' } }).pick).toBe(
      null,
    );
    const still = { ...IDLE, pick: picked('arm-1', 1) };
    expect(pruneEditing(drawing, still)).toBe(still);
  });
});
