import type { DiscMark } from '../../../../@types/galaxy/edit/DiscMark';
import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureEnv } from '../../../../@types/galaxy/edit/StructureEnv';
import { pickedCurve } from '../../../../utils/galaxy/structure/edit/pickedCurve';

/**
 * What an arrow does, `(dx, dy)` in screen px: under the move tool it shifts the arm, with a point
 * held it shifts the point, else up and down step through the curves.
 */
export function nudgeCommand(env: StructureEnv, dx: number, dy: number): StructureCommand | null {
  const { editing, projection } = env;
  const held = pickedCurve(env.drawing, editing);
  const moving = held !== null && editing.tool === 'move';
  if (!moving && (held === null || held.node === null)) {
    return dy === 0 ? null : { type: 'stepCurve', by: dy > 0 ? 1 : -1 };
  }
  const { nodes } = held.curve;
  const from: DiscMark = nodes[moving ? Math.floor(nodes.length / 2) : held.node!]!;
  const at = projection?.toScreen(from.angle, from.radius);
  const to = at && projection!.fromScreen(at[0] + dx, at[1] + dy, from);
  if (!to) return null;
  return moving ? { type: 'moveArm', from, to } : { type: 'movePoint', to };
}
