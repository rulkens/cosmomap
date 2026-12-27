import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import { centreParts } from '../centreParts';
import { patchEditing } from './patchEditing';
import { pickedCurve } from './pickedCurve';

/** `editing` without what the drawing no longer has: after undo, redo or a new galaxy. */
export function pruneEditing(
  drawing: StructureDrawing,
  editing: StructureEditing,
): StructureEditing {
  const has = (id: string | null) => drawing.arms.some((c) => c.id === id);
  const held = pickedCurve(drawing, editing);
  const { pick, tool, hover, scrolled, draftParent } = editing;
  const next =
    pick?.type === 'outline'
      ? centreParts(drawing.centre)[pick.part]
        ? pick
        : null
      : held && ({ type: 'curve', id: held.curve.id, node: held.node } as const);
  return patchEditing(editing, {
    pick: next,
    // A join, a parent or a move has nothing to act on without its curve.
    tool: held || tool === 'select' || tool === 'draw' ? tool : 'select',
    hover: has(hover) ? hover : null,
    scrolled: has(scrolled) ? scrolled : null,
    draftParent: has(draftParent) ? draftParent : null,
  });
}
