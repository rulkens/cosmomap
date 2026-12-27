import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import { removeNode } from '../curves/nodes/removeNode';
import { removeCurve } from '../curves/removeCurve';
import { centreParts } from '../centreParts';
import { draftCommand } from './draftCommand';
import { pickedCurve } from './pickedCurve';
import { structureResult } from './structureResult';
import { withNodes } from './withNodes';

/** Takes the last draft point, else the picked outline, else the held point, else the curve. */
export function deleteCommand(
  drawing: StructureDrawing,
  editing: StructureEditing,
  rules: StructureRules,
): StructureResult {
  if (editing.tool === 'draw') {
    return draftCommand(drawing, editing, { type: 'dropDraftPoint' }, rules);
  }
  const { pick } = editing;
  if (pick?.type === 'outline') {
    const outline = centreParts(drawing.centre)[pick.part];
    if (!outline) return structureResult(drawing, editing);
    const centre = drawing.centre.filter((o) => o !== outline);
    return structureResult({ ...drawing, centre }, editing, { patch: { pick: null } });
  }
  const held = pickedCurve(drawing, editing);
  if (!held) return structureResult(drawing, editing);
  const { curve, node } = held;
  const { id } = curve;
  if (node === null) {
    return structureResult(drawing, editing, {
      arms: removeCurve(drawing.arms, id),
      patch: { pick: null, tool: 'select' },
    });
  }
  // A held point never falls through to deleting the curve.
  const rest = removeNode(curve.nodes, node);
  if (!rest) return structureResult(drawing, editing);
  return structureResult(drawing, editing, {
    arms: withNodes(drawing.arms, id, rest, rules.spursFollow),
    patch: { pick: { type: 'curve', id, node: Math.min(node, rest.length - 1) } },
  });
}
