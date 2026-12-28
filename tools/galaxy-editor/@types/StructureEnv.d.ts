import type { DiscMark } from './DiscMark';
import type { DiscProjection } from './DiscProjection';
import type { StructureDrawing } from './StructureDrawing';
import type { StructureEditing } from './StructureEditing';
import type { StructureRules } from './StructureRules';

/** All an action may look at. */
export type StructureEnv = {
  readonly drawing: StructureDrawing;
  readonly editing: StructureEditing;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly hidden: boolean;
  /** Where the pointer is on the disc. */
  readonly cursor: DiscMark | null;
  readonly projection: DiscProjection | null;
  readonly rules: StructureRules;
};
