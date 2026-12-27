import type { StructureDrawing } from '../@types/StructureDrawing';
import type { StructureEditing } from '../@types/StructureEditing';
import type { StructureResult } from '../@types/StructureResult';
import { structureResult } from './structureResult';

/** Esc: one level a press, a draft or a waiting tool, then the held point, then the pick. */
export function stepBack(drawing: StructureDrawing, editing: StructureEditing): StructureResult {
  const { tool, pick } = editing;
  const patch: Partial<StructureEditing> =
    tool !== 'select'
      ? { tool: 'select', draft: [], draftParent: null }
      : pick?.type === 'curve' && pick.node !== null
        ? { pick: { ...pick, node: null } }
        : { pick: null };
  return structureResult(drawing, editing, { patch });
}
