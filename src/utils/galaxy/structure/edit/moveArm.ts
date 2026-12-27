import type { DiscMark } from '../../../../@types/galaxy/edit/DiscMark';
import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import { nearestAngle } from '../../../math/nearestAngle';
import { nearestOnCurve } from '../curves/nearestOnCurve';
import { descendsFrom } from './descendsFrom';
import { pickedCurve } from './pickedCurve';
import { structureResult } from './structureResult';

/**
 * The picked curve and its spurs turned about the centre and grown, by the step from `from` to
 * `to`: the pitch and the shape in every view are kept, and so are the widths.
 */
export function moveArm(
  drawing: StructureDrawing,
  editing: StructureEditing,
  { from, to }: { readonly from: DiscMark; readonly to: DiscMark },
  rules: StructureRules,
): StructureResult {
  const { arms } = drawing;
  const held = pickedCurve(drawing, editing);
  let turn = nearestAngle(to.angle, from.angle) - from.angle;
  let grow = to.radius / from.radius;
  if (!held || (turn === 0 && grow === 1)) return structureResult(drawing, editing);
  const { curve } = held;
  const parent = rules.spursFollow ? arms.find((c) => c.id === curve.parent) : undefined;
  if (parent) {
    // A spur slides along its arm: its first point goes to the nearest place on it.
    const first = curve.nodes[0]!;
    const at = nearestOnCurve(parent.nodes, {
      angle: first.angle + turn,
      radius: first.radius * grow,
    });
    turn = nearestAngle(at.angle, first.angle) - first.angle;
    grow = at.radius / first.radius;
  }
  const taken = new Set(
    arms.filter((c) => c === curve || descendsFrom(arms, c.id, curve.id)).map((c) => c.id),
  );
  const radii = arms.filter((c) => taken.has(c.id)).flatMap((c) => c.nodes.map((n) => n.radius));
  const [least, most] = rules.radius;
  // One scale for all, so a limit stops the whole move; a point already outside does not force it.
  const scale = Math.min(
    Math.max(1, most / Math.max(...radii)),
    Math.max(Math.min(1, least / Math.min(...radii)), grow),
  );
  return structureResult(drawing, editing, {
    arms: arms.map((c) =>
      taken.has(c.id)
        ? {
            ...c,
            nodes: c.nodes.map((n) => ({ ...n, angle: n.angle + turn, radius: n.radius * scale })),
          }
        : c,
    ),
  });
}
