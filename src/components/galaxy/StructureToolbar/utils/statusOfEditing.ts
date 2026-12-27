import type { StructureEnv } from '../../../../@types/galaxy/edit/StructureEnv';
import { pickedCurve } from '../../../../utils/galaxy/structure/edit/pickedCurve';

/** One line saying what the next press does. */
export function statusOfEditing(env: StructureEnv): string {
  const { drawing, editing, hidden } = env;
  const { tool, pick, draft, draftParent } = editing;
  if (hidden) return 'Structure hidden';
  if (tool === 'draw') {
    if (draft.length === 0) {
      return 'Click along the curve from the inside out; start on an arm to draw its spur';
    }
    const what = draftParent === null ? 'an arm' : 'a spur';
    return `Drawing ${what}: ${draft.length < 2 ? 'click the next point' : '↵ finishes it'}`;
  }
  if (tool === 'join') return 'Click the curve to join on';
  if (tool === 'parent') return 'Click the arm this spur leaves';
  if (tool === 'move') return 'Drag the curve, or nudge it with the arrows';
  if (pick?.type === 'outline') return pick.part === 'bar' ? 'Bar' : 'Bulge';
  const held = pickedCurve(drawing, editing);
  if (held) {
    const { kind, nodes } = held.curve;
    const name = kind === 'barLane' ? 'Bar lane' : `${kind[0]!.toUpperCase()}${kind.slice(1)}`;
    return held.node === null
      ? `${name}: drag a point, or click the line to add one`
      : `${name}, point ${held.node + 1} of ${nodes.length}`;
  }
  return drawing.arms.length === 0 ? 'Draw the first arm with a' : 'Click a line to pick it';
}
