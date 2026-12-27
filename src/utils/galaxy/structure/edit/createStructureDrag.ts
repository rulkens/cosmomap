import type { DiscMark } from '../../../../@types/galaxy/edit/DiscMark';
import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureDragHost } from '../../../../@types/galaxy/edit/StructureDragHost';
import type { StructureGrab } from '../../../../@types/galaxy/edit/StructureGrab';
import type { StructureSnapshot } from '../../../../@types/galaxy/edit/StructureSnapshot';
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

/**
 * The pointer's hold on the structure, outside React. Every move is computed from the drawing as
 * it was taken hold of, and any number of moves in a frame make one command.
 */
export function createStructureDrag(host: StructureDragHost) {
  let held: { target: StructureGrab; from: StructureSnapshot } | null = null;
  // The newest pointer position not yet applied, and the frame that will apply it.
  let waiting: { at: DiscMark; frame: number } | null = null;
  let lastAt: DiscMark | null = null;

  const apply = (): void => {
    if (!waiting) return;
    const { at, frame } = waiting;
    cancelAnimationFrame(frame);
    waiting = null;
    host.moved?.(at);
    const command = held && commandFor(held.target, at, held.from);
    if (command) host.apply(command, held!.from, 'drag');
  };
  const run = (command: StructureCommand, step: string): void =>
    host.apply(command, host.read(), step);
  const hold = (target: StructureGrab): void => {
    held = { target, from: host.read() };
  };
  const grab = (
    target: StructureGrab,
    e?: Pick<PointerEvent, 'button' | 'stopPropagation'>,
  ): void => {
    e?.stopPropagation();
    if (e && e.button !== 0) return;
    apply();
    const id = pickedCurve(host.read().drawing, host.read().editing)?.curve.id;
    if (target.type === 'outline') {
      run({ type: 'press', pick: { type: 'outline', part: target.part } }, 'drag');
    } else if (target.type !== 'arm' && id !== undefined) {
      run({ type: 'press', pick: { type: 'curve', id, node: target.node } }, 'drag');
    }
    hold(target);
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
      run({ type: 'insertPoint', at }, 'drag');
      hold({ type: 'node', node: Math.floor(at) + 1 });
    },
    release: (): void => {
      apply();
      // Only now: swapping the axes under a held handle would hand the pointer the other one.
      if (held?.target.type === 'outline') run({ type: 'releaseOutline' }, 'drag');
      held = null;
      host.end();
    },
    /** True where a drag was in hand and has been put back. */
    cancel: (): boolean => {
      if (!held) return false;
      if (waiting) cancelAnimationFrame(waiting.frame);
      waiting = null;
      held = null;
      host.cancelled();
      return true;
    },
    /** One wheel step over a point of the picked curve; the steps up to `endScroll` are one. */
    scrollWidth: (node: number, factor: number): void => {
      apply();
      const from = host.read();
      const width = pickedCurve(from.drawing, from.editing)?.curve.nodes[node]?.width;
      if (width !== undefined) {
        host.apply({ type: 'setPointWidth', node, width: width * factor }, from, 'wheel');
      }
    },
    endScroll: (): void => host.end(),
  };
}
