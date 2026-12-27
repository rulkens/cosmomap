import type { GalaxyArmCurve } from '../../../../@types/galaxy/GalaxyArmCurve';
import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';

/** The picked curve and its held point; null with no curve picked. */
export function pickedCurve(
  { arms }: StructureDrawing,
  { pick }: StructureEditing,
): { readonly curve: GalaxyArmCurve; readonly node: number | null } | null {
  if (pick?.type !== 'curve') return null;
  const curve = arms.find((c) => c.id === pick.id);
  if (!curve) return null;
  const node = pick.node !== null && curve.nodes[pick.node] ? pick.node : null;
  return { curve, node };
}
