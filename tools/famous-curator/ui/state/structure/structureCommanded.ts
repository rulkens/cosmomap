import { createAction } from '@reduxjs/toolkit';
import type { StructureCommand } from '../../../../galaxy-editor/@types/StructureCommand';
import type { StructureSnapshot } from '../../../../galaxy-editor/@types/StructureSnapshot';

/**
 * An edit asked of the drawing. `from` is what a drag took hold of; commands of one `step` are one
 * undo step. No reducer takes it: `watchStructureSaga` makes the edit before `dispatch` returns.
 */
export const structureCommanded = createAction<{
  readonly command: StructureCommand;
  readonly step?: string;
  readonly from?: StructureSnapshot;
}>('structure/commanded');
