import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import { curveFromPoints } from '../curves/curveFromPoints';
import { nearestOnCurve } from '../curves/nearestOnCurve';
import { newCurveId } from '../curves/newCurveId';
import { structureResult } from './structureResult';

/** The curve being drawn: its points, and the curve they make. */
export function draftCommand(
  drawing: StructureDrawing,
  editing: StructureEditing,
  command: Extract<StructureCommand, { type: 'draftPoint' | 'dropDraftPoint' | 'finishDraft' }>,
  rules: StructureRules,
): StructureResult {
  const { arms } = drawing;
  const { draft, draftParent } = editing;
  if (editing.tool !== 'draw') return structureResult(drawing, editing);

  switch (command.type) {
    case 'draftPoint': {
      // Begun on an arm, the curve is that arm's spur and starts on its line.
      const arm =
        draft.length === 0 ? arms.find((c) => c.id === command.on && c.kind === 'arm') : undefined;
      const { angle, radius } = arm ? nearestOnCurve(arm.nodes, command.at) : command.at;
      const [least, most] = rules.radius;
      const point = { angle, radius: Math.min(most, Math.max(least, radius)) };
      return structureResult(drawing, editing, {
        patch: { draft: [...draft, point], draftParent: arm?.id ?? draftParent },
      });
    }
    case 'dropDraftPoint': {
      const rest = draft.slice(0, -1);
      return structureResult(drawing, editing, {
        patch: { draft: rest, draftParent: rest.length ? draftParent : null },
      });
    }
    case 'finishDraft': {
      if (draft.length < 2) return structureResult(drawing, editing);
      const parent = arms.some((c) => c.id === draftParent) ? draftParent : null;
      const kind = parent === null ? 'arm' : 'spur';
      const taken = [...arms, ...rules.mapCurveIds.map((used) => ({ id: used }))];
      const id = newCurveId(taken, kind);
      const { width, contrast, look } = rules.newArm;
      const drawn = curveFromPoints(draft, id);
      const nodes = drawn.nodes.map((n) => ({ ...n, width, contrast }));
      return structureResult(drawing, editing, {
        arms: [...arms, { ...drawn, kind, parent, look, nodes }],
        patch: {
          pick: { type: 'curve', id, node: null },
          tool: 'select',
          draft: [],
          draftParent: null,
        },
      });
    }
  }
}
