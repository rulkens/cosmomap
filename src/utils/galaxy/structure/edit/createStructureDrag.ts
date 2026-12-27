import type { DiscMark } from '../../../../@types/galaxy/edit/DiscMark';
import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureDragHost } from '../../../../@types/galaxy/edit/StructureDragHost';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureGrab } from '../../../../@types/galaxy/edit/StructureGrab';
import type { StructureSnapshot } from '../../../../@types/galaxy/edit/StructureSnapshot';
import { centreParts } from '../centreParts';
import { ellipsePoint } from '../ellipsePoint';
import { pickedCurve } from './pickedCurve';

const commandFor = (
  target: StructureGrab,
  to: DiscMark,
  from: StructureSnapshot,
): StructureCommand | null => {
  switch (target.type) {
    case 'node':
      return { type: 'movePoint', to };
    case 'width': {
      const held = pickedCurve(from.drawing, from.editing)?.curve.nodes[target.node];
      if (!held) return null;
      const distance = Math.hypot(
        to.radius * Math.cos(to.angle) - held.radius * Math.cos(held.angle),
        to.radius * Math.sin(to.angle) - held.radius * Math.sin(held.angle),
      );
      return { type: 'setPointWidth', node: target.node, width: 2 * (distance - target.slack) };
    }
    case 'outline':
      return { type: 'setOutline', part: target.part, handle: target.handle, to };
    case 'arm':
      return { type: 'moveArm', from: target.from, to };
  }
};

/** What an edit changes: the hover and the wheel's band are not edits. */
const markOf = ({ drawing, editing }: StructureSnapshot): readonly unknown[] => [
  drawing.arms,
  JSON.stringify([drawing.centre, editing.pick, editing.tool]),
];

/**
 * The pointer's hold on the structure, outside React. Every move is computed from the drawing as
 * it was taken hold of, and any number of moves in a frame make one command. An edit that is not
 * the drag's own (a key, the wheel, another galaxy) ends the hold, so a move cannot undo it.
 */
export function createStructureDrag(host: StructureDragHost) {
  let held: {
    target: StructureGrab;
    from: StructureSnapshot;
    /** The editing that goes with the drawing a cancel puts back. */
    back: StructureEditing;
    /** The mark as the drag's last command left it. */
    left: readonly unknown[];
  } | null = null;
  // The newest pointer position not yet applied, and the frame that will apply it.
  let waiting: { at: DiscMark; frame: number } | null = null;
  let lastAt: DiscMark | null = null;

  const stillHeld = () => {
    if (held && markOf(host.read()).some((part, i) => part !== held!.left[i])) held = null;
    return held;
  };
  const apply = (): void => {
    if (!waiting) return;
    const { at, frame } = waiting;
    cancelAnimationFrame(frame);
    waiting = null;
    host.moved?.(at);
    const hold = stillHeld();
    const command = hold && commandFor(hold.target, at, hold.from);
    if (!command) return;
    host.apply(command, hold.from, 'drag');
    hold.left = markOf(host.read());
  };
  const run = (command: StructureCommand, step: string): void =>
    host.apply(command, host.read(), step);
  const take = (target: StructureGrab, back?: StructureEditing): void => {
    const from = host.read();
    held = { target, from, back: back ?? from.editing, left: markOf(from) };
  };
  const grab = (
    target: StructureGrab,
    e?: Pick<PointerEvent, 'button' | 'stopPropagation'>,
  ): void => {
    e?.stopPropagation();
    if (e && e.button !== 0) return;
    apply();
    const { drawing, editing } = host.read();
    // While drawing, a handle under the press is a point of the new curve: only outlines have them.
    if (editing.tool === 'draw') {
      const outline = target.type === 'outline' && centreParts(drawing.centre)[target.part];
      if (!outline) return;
      const at = ellipsePoint(outline, target.handle === 'a' ? 0 : 0.25);
      return run({ type: 'draftPoint', at, on: null }, 'drag');
    }
    const id = pickedCurve(drawing, editing)?.curve.id;
    if (target.type === 'outline') {
      run({ type: 'press', pick: { type: 'outline', part: target.part } }, 'drag');
    } else if (target.type !== 'arm' && id !== undefined) {
      run({ type: 'press', pick: { type: 'curve', id, node: target.node } }, 'drag');
    }
    take(target);
  };

  return {
    grab,
    /** Where the pointer is, held or not. */
    point: (at: DiscMark): void => {
      lastAt = at;
      waiting = { at, frame: waiting?.frame ?? requestAnimationFrame(apply) };
    },
    cursorNow: (): DiscMark | null => lastAt,
    /**
     * A press on the picked line, `at` along it and `mark` on the disc: a new point, or with
     * Shift or the move tool the whole arm. The drag that follows is the same undo step.
     */
    pressLine: (at: number, mark: DiscMark, shift: boolean): void => {
      apply();
      if (shift || host.read().editing.tool === 'move') return grab({ type: 'arm', from: mark });
      const back = host.read().editing;
      run({ type: 'insertPoint', at }, 'drag');
      take({ type: 'node', node: Math.floor(at) + 1 }, back);
    },
    release: (): void => {
      apply();
      // Only now: swapping the axes under a held handle would hand the pointer the other one.
      if (stillHeld()?.target.type === 'outline') run({ type: 'releaseOutline' }, 'drag');
      held = null;
      host.end();
    },
    /** True where a drag was in hand and has been put back. */
    cancel: (): boolean => {
      const hold = stillHeld();
      if (!hold) return false;
      if (waiting) cancelAnimationFrame(waiting.frame);
      waiting = null;
      held = null;
      host.cancelled(hold.back);
      return true;
    },
    /**
     * One wheel step over point `node` of curve `id`, dead unless that curve is still picked; the
     * steps up to `endScroll` are one.
     */
    scrollWidth: (id: string, node: number, factor: number): void => {
      apply();
      const from = host.read();
      const picked = pickedCurve(from.drawing, from.editing)?.curve;
      const width = picked?.id === id ? picked.nodes[node]?.width : undefined;
      if (width !== undefined) {
        host.apply({ type: 'setPointWidth', node, width: width * factor }, from, 'wheel');
      }
    },
    endScroll: (): void => host.end(),
  };
}
