import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import { newCurveId } from '../curves/newCurveId';
import { pickedCurve } from './pickedCurve';
import { structureResult } from './structureResult';

/** Tops the picked arm, or every arm with nothing picked, up to the usual number of spurs. */
export function generateSpurs(
  drawing: StructureDrawing,
  editing: StructureEditing,
  rules: StructureRules,
): StructureResult {
  const held = pickedCurve(drawing, editing)?.curve;
  const { missing } = rules.spurs;
  if (!missing || (editing.pick && held?.kind !== 'arm')) {
    return structureResult(drawing, editing);
  }
  const seeds = missing(drawing.arms, held?.id ?? null);
  if (seeds.length === 0) return structureResult(drawing, editing);
  const { look } = rules.newArm;
  const arms = seeds.reduce<readonly GalaxyArmCurve[]>((all, { parent, nodes }) => {
    const taken = [...all, ...rules.mapCurveIds.map((used) => ({ id: used }))];
    const id = newCurveId(taken, 'spur');
    return [...all, { id, kind: 'spur', parent, look, significance: 1, nodes }];
  }, drawing.arms);
  return structureResult(drawing, editing, { arms });
}
