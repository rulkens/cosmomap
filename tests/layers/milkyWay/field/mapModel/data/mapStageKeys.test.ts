/** Risk: dragging the single stars' size rebakes the ISM map, though only a uniform moved. */
import { expect, it } from 'vitest';
import { MAP_STAGES } from '../../../../../../src/layers/milkyWay/field/mapModel/data/mapStages.constants';
import type { FieldStageContext } from '../../../../../../src/layers/milkyWay/field/stages/@types/FieldStageContext';

it('keys the ISM map on what its bake reads, not on the whole geometry and look', () => {
  const [generator, network] = [{}, {}];
  const key = (outerRadius: number, starSize: number) =>
    MAP_STAGES.find((row) => row.name === 'ismMap')!.key({
      input: {
        geometry: { outerRadius },
        fieldTuning: { ismMap: { generator } },
        mapLook: { network, dustDetail: 1, dustContrast: 1, stars: { size: starSize } },
      },
      dust: null,
    } as unknown as FieldStageContext);
  expect(key(10, 2)).toEqual(key(10, 1));
  expect(key(11, 1)).not.toEqual(key(10, 1));
});
