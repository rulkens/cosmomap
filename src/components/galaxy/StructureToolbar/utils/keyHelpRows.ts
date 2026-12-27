import type { StructureAction } from '../../../../@types/galaxy/edit/StructureAction';
import type { StructureEnv } from '../../../../@types/galaxy/edit/StructureEnv';
import { printedKey } from './printedKey';

const POINTER_ROWS = [
  ['drag', 'A point; its square sets the width'],
  ['scroll on point', 'Width'],
  ['click line', 'Add a point to the picked curve'],
  ['⇧ drag line', 'Move the whole arm'],
  ['drag move handle', 'Move the whole arm'],
  ['draw, starting on an arm', 'Its spur'],
] as const;

/** Every key and pointer gesture with what it does; actions sharing a label share a row. */
export function keyHelpRows(
  actions: readonly StructureAction[],
  env: StructureEnv,
): readonly (readonly [string, string])[] {
  const rows = new Map<string, Set<string>>();
  for (const { keys, label, shown } of actions) {
    if (keys.length === 0 || shown?.(env) === false) continue;
    const at = rows.get(label) ?? new Set<string>();
    keys.forEach((key) => at.add(printedKey(key)));
    rows.set(label, at);
  }
  return [
    ...POINTER_ROWS,
    ...[...rows].map(([label, keys]) => [[...keys].join(' '), label] as const),
  ];
}
