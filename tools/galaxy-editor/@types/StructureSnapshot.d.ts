import type { StructureDrawing } from './StructureDrawing';
import type { StructureEditing } from './StructureEditing';

/** What a command starts from. */
export type StructureSnapshot = {
  readonly drawing: StructureDrawing;
  readonly editing: StructureEditing;
};
