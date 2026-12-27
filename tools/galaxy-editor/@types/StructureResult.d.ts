import type { StructureDrawing } from './StructureDrawing';
import type { StructureEditing } from './StructureEditing';
import type { StructureRecut } from '../../../src/layers/milkyWay/@types/galaxy/structure/StructureRecut';

/** What one command made. */
export type StructureResult = {
  /** The same object when nothing drawn changed: the tool then makes no undo step. */
  readonly drawing: StructureDrawing;
  readonly editing: StructureEditing;
  readonly recut: StructureRecut | null;
};
