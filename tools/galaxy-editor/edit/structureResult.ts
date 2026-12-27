import type { StructureDrawing } from '../@types/StructureDrawing';
import type { StructureEditing } from '../@types/StructureEditing';
import type { StructureRecut } from '../../../src/layers/milkyWay/@types/galaxy/structure/StructureRecut';
import type { StructureResult } from '../@types/StructureResult';
import type { GalaxyArmCurve } from '../../../src/@types/galaxy/GalaxyArmCurve';
import { patchEditing } from './patchEditing';

/** A result: the same drawing when `arms` are its own, the same editing when `patch` says nothing new. */
export function structureResult(
  drawing: StructureDrawing,
  editing: StructureEditing,
  {
    arms = drawing.arms,
    patch = {},
    recut = null,
  }: {
    arms?: readonly GalaxyArmCurve[];
    patch?: Partial<StructureEditing>;
    recut?: StructureRecut | null;
  } = {},
): StructureResult {
  return {
    drawing: arms === drawing.arms ? drawing : { ...drawing, arms },
    editing: patchEditing(editing, patch),
    recut,
  };
}
