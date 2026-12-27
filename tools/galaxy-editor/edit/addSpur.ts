import type { StructureDrawing } from '../@types/StructureDrawing';
import type { StructureEditing } from '../@types/StructureEditing';
import type { StructureResult } from '../@types/StructureResult';
import type { StructureRules } from '../@types/StructureRules';
import { newCurveId } from '../../../src/utils/galaxy/structure/curves/newCurveId';
import { pickedSpur } from './pickedSpur';
import { structureResult } from './structureResult';

/** A spur off the picked arm, from the held point else its barest stretch, and picked. */
export function addSpur(
  drawing: StructureDrawing,
  editing: StructureEditing,
  rules: StructureRules,
): StructureResult {
  const { arms } = drawing;
  const spur = pickedSpur(drawing, editing, rules);
  if (!spur) return structureResult(drawing, editing);
  const { arm, nodes } = spur;
  const taken = [...arms, ...rules.mapCurveIds.map((used) => ({ id: used }))];
  const id = newCurveId(taken, 'spur');
  const { look } = rules.newArm;
  return structureResult(drawing, editing, {
    arms: [...arms, { id, kind: 'spur', parent: arm.id, look, significance: 1, nodes }],
    patch: {
      pick: { type: 'curve', id, node: null },
      tool: 'select',
      draft: [],
      draftParent: null,
    },
  });
}
