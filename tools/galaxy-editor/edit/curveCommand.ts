import type { StructureCommand } from '../@types/StructureCommand';
import type { StructureDrawing } from '../@types/StructureDrawing';
import type { StructureEditing } from '../@types/StructureEditing';
import type { StructureResult } from '../@types/StructureResult';
import type { StructureRules } from '../@types/StructureRules';
import { CURVE_WIDTH_LIMITS } from '../../../src/data/galaxy/curveLimits.constants';
import { meanWidth } from '../curves/meanWidth';
import { nearestOnCurve } from '../../../src/utils/galaxy/structure/curves/nearestOnCurve';
import { newCurveId } from '../../../src/utils/galaxy/structure/curves/newCurveId';
import { insertNode } from '../../../src/utils/galaxy/structure/curves/nodes/insertNode';
import { moveNode } from '../../../src/utils/galaxy/structure/curves/nodes/moveNode';
import { setNodeWidth } from '../../../src/utils/galaxy/structure/curves/nodes/setNodeWidth';
import { splitCurve } from '../../../src/utils/galaxy/structure/curves/splitCurve';
import { pickedCurve } from './pickedCurve';
import { structureResult } from './structureResult';
import { withNodes } from './withNodes';

const KINDS = ['arm', 'spur', 'filament'] as const;

/** What changes the picked curve itself. */
export function curveCommand(
  drawing: StructureDrawing,
  editing: StructureEditing,
  command: Extract<
    StructureCommand,
    {
      type:
        | 'movePoint'
        | 'insertPoint'
        | 'setPointWidth'
        | 'scaleWidth'
        | 'setMeanWidth'
        | 'split'
        | 'cycleKind';
    }
  >,
  rules: StructureRules,
): StructureResult {
  const { arms } = drawing;
  const held = pickedCurve(drawing, editing);
  if (!held) return structureResult(drawing, editing);
  const { curve, node } = held;
  const { id, nodes } = curve;
  const pickAt = (at: number | null) => ({ pick: { type: 'curve', id, node: at } as const });
  const reshaped = (next: typeof nodes) => withNodes(arms, id, next, rules.spursFollow);

  switch (command.type) {
    case 'movePoint': {
      if (node === null) break;
      const [least, most] = rules.radius;
      const to = {
        angle: command.to.angle,
        radius: Math.min(most, Math.max(least, command.to.radius)),
      };
      const was = nodes[node]!;
      if (to.angle === was.angle && to.radius === was.radius) break;
      const parent =
        node === 0 && rules.spursFollow ? arms.find((c) => c.id === curve.parent) : undefined;
      const at = parent ? nearestOnCurve(parent.nodes, to) : to;
      return structureResult(drawing, editing, { arms: reshaped(moveNode(nodes, node, at)) });
    }
    case 'insertPoint': {
      const next = insertNode(nodes, command.at);
      return structureResult(drawing, editing, {
        arms: reshaped(next),
        patch: pickAt(Math.floor(command.at) + 1),
      });
    }
    case 'setPointWidth': {
      if (!nodes[command.node]) break;
      const next = setNodeWidth(nodes, command.node, command.width);
      const same = next[command.node]!.width === nodes[command.node]!.width;
      return structureResult(drawing, editing, {
        arms: same ? arms : reshaped(next),
        patch: { ...pickAt(command.node), scrolled: id },
      });
    }
    case 'scaleWidth':
    case 'setMeanWidth': {
      const factor =
        command.type === 'scaleWidth' ? command.factor : command.width / meanWidth(curve);
      // Only a factor takes the held point alone; a mean is the whole curve's.
      const only = command.type === 'scaleWidth' ? node : null;
      const scaled = (i: number) => only === null || only === i;
      const widths = nodes.filter((_, i) => scaled(i)).map((n) => n.width);
      const [least, most] = CURVE_WIDTH_LIMITS;
      // One factor for all, so a limit stops the whole change and the width's profile stays.
      const limited = Math.min(
        Math.max(1, most / Math.max(...widths)),
        Math.max(Math.min(1, least / Math.min(...widths)), factor),
      );
      const next = nodes.map((n, i) => (scaled(i) ? { ...n, width: n.width * limited } : n));
      const same = next.every((n, i) => n.width === nodes[i]!.width);
      return structureResult(drawing, editing, { arms: same ? arms : reshaped(next) });
    }
    case 'split': {
      if (node === null || node <= 0 || node >= nodes.length - 1) break;
      const taken = [...arms, ...rules.mapCurveIds.map((used) => ({ id: used }))];
      const outer = newCurveId(taken, curve.kind);
      // The halves share the point; the inner one, under this id, stays picked.
      return structureResult(drawing, editing, {
        arms: splitCurve(arms, id, node, outer),
        recut: { type: 'split', id, node, outer },
      });
    }
    case 'cycleKind': {
      const at = (KINDS as readonly (typeof curve.kind)[]).indexOf(curve.kind);
      const kind = KINDS[(at + 1) % KINDS.length]!;
      return structureResult(drawing, editing, {
        arms: arms.map((c) => (c === curve ? { ...c, kind } : c)),
      });
    }
  }
  return structureResult(drawing, editing);
}
