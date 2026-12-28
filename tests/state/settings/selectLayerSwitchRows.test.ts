import { describe, expect, it } from 'vitest';
import { selectLayerSwitchRows } from '../../../src/state/settings/selectLayerSwitchRows';
import { APP_SECTION_ROWS } from '../../../src/compositions/appLayerRows';
import { setGalaxyCatalogVisible } from '../../../src/layers/galaxyCatalog/state/galaxyCatalogs/slice';
import { rootReducer } from '../../../src/store/rootReducer';
import { stateAfter } from '../../fixtures/stateAfter';
import type { RootState } from '../../../src/store/types';

function rowById(state: RootState, id: string) {
  const row = selectLayerSwitchRows(state, APP_SECTION_ROWS).find((r) => r.id === id);
  if (!row) throw new Error(`no row ${id}`);
  return row;
}

const flip = (state: RootState, id: string, on: boolean): RootState =>
  rowById(state, id).set(on).reduce(rootReducer, state);

describe('selectLayerSwitchRows', () => {
  // Read-after-write through the real reducer: a row that reads one switch and writes another
  // is a switch that refuses to flip.
  it("a row's set flips its own value, both ways, for every Layer", () => {
    const init = stateAfter();
    for (const { id, enabled } of selectLayerSwitchRows(init, APP_SECTION_ROWS)) {
      const flipped = flip(init, id, !enabled);
      expect(rowById(flipped, id).enabled, id).toBe(!enabled);
      expect(rowById(flip(flipped, id, enabled), id).enabled, id).toBe(enabled);
    }
  });

  it('a flip writes the section switch and leaves the parts alone', () => {
    const onlySdss = stateAfter(setGalaxyCatalogVisible({ id: '2mrs', enabled: false }));
    const off = flip(onlySdss, 'survey', false);
    expect(off.settings.galaxyCatalogs.enabled).toBe(false);
    expect(off.settings.galaxyCatalogs.items).toBe(onlySdss.settings.galaxyCatalogs.items);
  });
});
