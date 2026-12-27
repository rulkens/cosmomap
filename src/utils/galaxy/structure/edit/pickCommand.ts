import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructurePick } from '../../../../@types/galaxy/edit/StructurePick';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import { joinCurves } from '../curves/joinCurves';
import { descendsFrom } from './descendsFrom';
import { pickedCurve } from './pickedCurve';
import { structureResult } from './structureResult';

const curvePick = (id: string, node: number | null = null): StructurePick => ({
  type: 'curve',
  id,
  node,
});

/** What changes what is picked, or what the next press does. */
export function pickCommand(
  drawing: StructureDrawing,
  editing: StructureEditing,
  command: Extract<
    StructureCommand,
    { type: 'press' | 'tool' | 'stepCurve' | 'stepPoint' | 'parent' }
  >,
): StructureResult {
  const { arms } = drawing;
  const held = pickedCurve(drawing, editing);
  const keep = (patch: Partial<StructureEditing> = {}, next = {}): StructureResult =>
    structureResult(drawing, editing, { patch, ...next });
  const noDraft = { draft: [], draftParent: null };

  switch (command.type) {
    case 'press': {
      const { pick } = command;
      const { tool } = editing;
      // A tile pressed while drawing lights its curve and keeps the draft.
      if (tool === 'draw') return keep({ pick });
      const hit = pick?.type === 'curve' ? arms.find((c) => c.id === pick.id) : undefined;
      if ((tool === 'join' || tool === 'parent') && held && hit && hit.id !== held.curve.id) {
        const { id } = held.curve;
        const patch = { tool: 'select', pick: curvePick(id) } as const;
        if (tool === 'join') {
          return keep(patch, {
            arms: joinCurves(arms, id, hit.id),
            recut: { type: 'join', keep: id, other: hit.id },
          });
        }
        // A parent that leaves the held curve would close a loop no spur could follow.
        if (descendsFrom(arms, hit.id, id)) return keep(patch);
        return keep(patch, {
          arms: arms.map((c) => (c.id === id ? { ...c, parent: hit.id, kind: 'spur' } : c)),
        });
      }
      const next = tool === 'move' && pick?.type === 'curve' ? tool : 'select';
      return keep({ pick, tool: next, ...noDraft });
    }
    case 'tool': {
      const { tool } = command;
      if (tool === 'draw') return keep({ tool, pick: null, ...noDraft });
      if (tool !== 'select' && !held) return keep();
      return keep({ tool, ...noDraft });
    }
    case 'parent': {
      if (!held) return keep();
      const { id, parent } = held.curve;
      if (parent === null) return keep({ tool: 'parent', ...noDraft });
      return keep({}, { arms: arms.map((c) => (c.id === id ? { ...c, parent: null } : c)) });
    }
    case 'stepCurve': {
      if (arms.length === 0) return keep();
      const from = held ? arms.indexOf(held.curve) : command.by > 0 ? -1 : 0;
      const { id } = arms[(from + command.by + arms.length) % arms.length]!;
      return keep({ pick: curvePick(id) });
    }
    case 'stepPoint': {
      if (!held) return keep();
      const count = held.curve.nodes.length;
      const from = held.node ?? (command.by > 0 ? -1 : 0);
      return keep({ pick: curvePick(held.curve.id, (from + command.by + count) % count) });
    }
  }
}
