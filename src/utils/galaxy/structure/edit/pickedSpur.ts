import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { GalaxyCurveNode } from '../../../../@types/galaxy/GalaxyCurveNode';
import { freeRoot } from './freeRoot';
import { pickedCurve } from './pickedCurve';

const known = new WeakMap<readonly GalaxyArmCurve[], Map<string, readonly GalaxyCurveNode[]>>();

/**
 * The spur Add spur would give the picked arm, from the held point else its barest stretch; null
 * with no arm picked or no room. Made once for a list of arms and a point, not on every ask.
 */
export function pickedSpur(
  drawing: StructureDrawing,
  editing: StructureEditing,
  rules: StructureRules,
): { readonly arm: GalaxyArmCurve; readonly nodes: readonly GalaxyCurveNode[] } | null {
  const { arms } = drawing;
  const held = pickedCurve(drawing, editing);
  if (held?.curve.kind !== 'arm') return null;
  const { curve, node } = held;
  const of = known.get(arms) ?? new Map<string, readonly GalaxyCurveNode[]>();
  known.set(arms, of);
  const key = `${curve.id}:${node}`;
  const nodes =
    of.get(key) ??
    rules.spurs.one(arms, curve, node === null ? freeRoot(arms, curve) : curve.nodes[node]!);
  of.set(key, nodes);
  return nodes.length < 2 ? null : { arm: curve, nodes };
}
