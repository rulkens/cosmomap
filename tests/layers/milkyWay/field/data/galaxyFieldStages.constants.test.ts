/**
 * `runFieldStages` trusts the table's order: an after-edge must point at an earlier row, and a
 * sync row never waits on a step row (sync runs first, so it would read a stale token). Nothing
 * else checks the real table without a GPU device; this does.
 */
import { describe, expect, it } from 'vitest';

import { GALAXY_FIELD_STAGES } from '../../../../../src/layers/milkyWay/field/data/galaxyFieldStages.constants';
import { MAP_STAGES } from '../../../../../src/layers/milkyWay/field/mapModel/data/mapStages.constants';

describe.each([
  ['GALAXY_FIELD_STAGES', GALAXY_FIELD_STAGES],
  ['MAP_STAGES', MAP_STAGES],
])('%s', (_name, table) => {
  it('names every row exactly once', () => {
    const names = table.map((stage) => stage.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('points every after-edge at an earlier row', () => {
    table.forEach((stage, index) => {
      const earlier = table.slice(0, index).map((row) => row.name);
      for (const dep of stage.after) expect(earlier, `${stage.name} after ${dep}`).toContain(dep);
    });
  });

  it('never makes a sync row wait on a step row', () => {
    for (const stage of table.filter((row) => row.phase === 'sync')) {
      for (const dep of stage.after) {
        expect(table.find((row) => row.name === dep)?.phase).toBe('sync');
      }
    }
  });
});
