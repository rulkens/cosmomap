import type { StructureAction } from '../../../../@types/galaxy/edit/StructureAction';

/** The action a key press names, or null: a key that is not the editor's stays the browser's. */
export function actionForKey(
  actions: readonly StructureAction[],
  e: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>,
): StructureAction | null {
  if (e.altKey) return null;
  const key = e.key.toLowerCase();
  // Shift counts for letters and named keys; with a symbol it is how the symbol is typed.
  const shifted = e.shiftKey && (key.length > 1 || /[a-z]/.test(key));
  const combo = `${e.metaKey || e.ctrlKey ? 'mod+' : ''}${shifted ? 'shift+' : ''}${key}`;
  return actions.find((action) => action.keys.includes(combo)) ?? null;
}
