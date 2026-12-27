import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';

/** `editing` with `patch`, or itself where nothing differs, so a repeat renders nothing. */
export function patchEditing(
  editing: StructureEditing,
  patch: Partial<StructureEditing>,
): StructureEditing {
  const same = (Object.keys(patch) as (keyof StructureEditing)[]).every(
    (key) => JSON.stringify(editing[key]) === JSON.stringify(patch[key]),
  );
  return same ? editing : { ...editing, ...patch };
}
