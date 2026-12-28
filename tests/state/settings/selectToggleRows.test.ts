import { describe, expect, it } from 'vitest';
import { selectToggleRows } from '../../../src/state/settings/selectToggleRows';
import { APP_GUIDE_ROWS } from '../../../src/compositions/appLayerRows';
import { rootReducer } from '../../../src/store/rootReducer';
import { setPaletteOpen } from '../../../src/state/ui/uiSlice';
import type { RootState } from '../../../src/store/types';

const INIT: RootState = rootReducer(undefined, { type: '@@test/init' });
function rowById(state: RootState, id: string) {
  const row = selectToggleRows(state, APP_GUIDE_ROWS).find((r) => r.id === id);
  if (!row) throw new Error(`no row ${id}`);
  return row;
}

describe('selectToggleRows', () => {
  // Guards the re-render the `memo` Labels & Guides section relies on skipping.
  it('returns the same array when an unrelated slice changes', () => {
    const before = selectToggleRows(INIT, APP_GUIDE_ROWS);
    const after = selectToggleRows(rootReducer(INIT, setPaletteOpen(true)), APP_GUIDE_ROWS);
    expect(after).toBe(before);
  });

  // Read-after-write through the real reducer, for every label category and Layer row: a
  // row that reads one switch and writes another is a checkbox that refuses to flip.
  it("a row's set builds the action that flips its own value", () => {
    for (const { id } of selectToggleRows(INIT, APP_GUIDE_ROWS)) {
      const row = rowById(INIT, id);
      const next = row.set(!row.enabled).reduce(rootReducer, INIT);
      expect(rowById(next, id).enabled).toBe(!row.enabled);
    }
  });
});
