import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import { copyCurve } from '../curves/copyCurve';
import { newCurveId } from '../curves/newCurveId';
import { pickedCurve } from './pickedCurve';
import { structureResult } from './structureResult';

const meanContrast = ({ nodes }: GalaxyArmCurve): number =>
  nodes.reduce((sum, n) => sum + n.contrast, 0) / nodes.length;

/** A copy of the picked arm, else of the strongest, in the widest gap between arms, and picked. */
export function addArm(
  drawing: StructureDrawing,
  editing: StructureEditing,
  rules: StructureRules,
): StructureResult {
  const { arms } = drawing;
  const held = pickedCurve(drawing, editing)?.curve;
  const source =
    held?.kind === 'arm'
      ? held
      : arms.filter((c) => c.kind === 'arm').sort((a, b) => meanContrast(b) - meanContrast(a))[0];
  if (!source) return structureResult(drawing, editing);
  const copy = copyCurve(arms, source.id).at(-1)!;
  const { mapCurveIds } = rules;
  const taken = [...arms, ...mapCurveIds.map((used) => ({ id: used }))];
  const id = mapCurveIds.includes(copy.id) ? newCurveId(taken, 'arm') : copy.id;
  // Only a curve in `mapCurveIds` has light and dust to borrow.
  const borrowed = source.look ?? source.id;
  const look = mapCurveIds.includes(borrowed) ? borrowed : null;
  return structureResult(drawing, editing, {
    arms: [...arms, { ...copy, id, look }],
    patch: {
      pick: { type: 'curve', id, node: null },
      tool: 'select',
      draft: [],
      draftParent: null,
    },
  });
}
