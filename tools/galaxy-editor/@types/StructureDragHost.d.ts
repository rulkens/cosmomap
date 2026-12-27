import type { DiscMark } from './DiscMark';
import type { StructureCommand } from './StructureCommand';
import type { StructureEditing } from './StructureEditing';
import type { StructureSnapshot } from './StructureSnapshot';

/** What a tool gives the drag controller. */
export type StructureDragHost = {
  readonly read: () => StructureSnapshot;
  /** Runs `command` on `from`; commands of one `step` are one undo step. */
  readonly apply: (command: StructureCommand, from: StructureSnapshot, step: string) => void;
  /** A gesture is over: the next edit is its own undo step. */
  readonly end: () => void;
  /** The drag in hand is put back; `editing` is what goes with the drawing put back. */
  readonly cancelled: (editing: StructureEditing) => void;
  /** The pointer's place, once a frame. */
  readonly moved?: (at: DiscMark) => void;
};
