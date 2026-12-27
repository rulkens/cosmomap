/**
 * Risk: the map model pays for placement it never draws, or a change of model leaves a row of the
 * new table thinking it already ran.
 */
import { describe, expect, it } from 'vitest';
import { GALAXY_FIELD_STAGES } from '../../../../../../src/layers/milkyWay/field/data/galaxyFieldStages.constants';
import { MAP_STAGES } from '../../../../../../src/layers/milkyWay/field/mapModel/data/mapStages.constants';
import type { FieldStage } from '../../../../../../src/layers/milkyWay/field/stages/@types/FieldStage';
import type { FieldStageContext } from '../../../../../../src/layers/milkyWay/field/stages/@types/FieldStageContext';
import type { FieldStageLedger } from '../../../../../../src/layers/milkyWay/field/stages/@types/FieldStageLedger';
import { enterStageTable } from '../../../../../../src/layers/milkyWay/field/stages/utils/enterStageTable';
import { runFieldStages } from '../../../../../../src/layers/milkyWay/field/stages/utils/runFieldStages';

const ctx = {
  device: {
    createCommandEncoder: () => ({ finish: () => ({}) }),
    queue: { submit: () => {} },
  },
} as unknown as FieldStageContext;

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

  it('runs every row of the new table once after a switch of model', () => {
    const runs: string[] = [];
    const fake = (tag: string): readonly FieldStage[] =>
      (['ismMap', 'upload:field'] as const).map((name) => ({
        name,
        phase: 'sync',
        after: [],
        key: () => [],
        run: () => void runs.push(`${tag}:${name}`),
      }));
    const [field, map] = [fake('field'), fake('map')];
    const ledger: FieldStageLedger = { keys: new Map(), tokens: new Map() };
    for (const table of [field, field, map, map]) {
      enterStageTable(ledger, table);
      runFieldStages(table, ledger, ctx, 'sync');
    }
    expect(runs).toEqual(['field:ismMap', 'field:upload:field', 'map:ismMap', 'map:upload:field']);
  });
});
