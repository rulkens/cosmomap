import type { DiscMark } from './DiscMark';
import type { StructurePick } from './StructurePick';

/** The editor's own state, beside the drawing: nothing of it is saved. */
export type StructureEditing = {
  readonly pick: StructurePick | null;
  /** What the next press does. */
  readonly tool: 'select' | 'draw' | 'move' | 'join' | 'parent';
  readonly draft: readonly DiscMark[];
  /** The arm the draft's first point lies on: it will be that arm's spur. */
  readonly draftParent: string | null;
  readonly hover: string | null;
  /** The curve a wheel gesture is widening; its band shows with widths off. */
  readonly scrolled: string | null;
};
