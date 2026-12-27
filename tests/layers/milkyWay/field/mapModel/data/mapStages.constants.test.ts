/** Risk: the map model pays for placement it never draws, or a row runs before its input. */
import { describe, expect, it } from 'vitest';
import { GALAXY_FIELD_STAGES } from '../../../../../../src/layers/milkyWay/field/data/galaxyFieldStages.constants';
import { MAP_STAGES } from '../../../../../../src/layers/milkyWay/field/mapModel/data/mapStages.constants';

describe('MAP_STAGES', () => {
  it('places no clouds', () => {
    const names = MAP_STAGES.map((stage) => stage.name);
    expect(names.filter((name) => /^(scan|orientation|place):/.test(name))).toEqual([]);
  });

  it('runs every row after rows of its own table', () => {
    for (const table of [MAP_STAGES, GALAXY_FIELD_STAGES]) {
      table.forEach((stage, i) => {
        const earlier = table.slice(0, i).map((s) => s.name);
        for (const dep of stage.after) expect(earlier).toContain(dep);
      });
    }
  });
});
