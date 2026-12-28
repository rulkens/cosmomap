/** Risk: dragging the single stars' size rebakes the ISM map, though only a uniform moved. */
import { expect, it } from 'vitest';
import { MAP_STAGES } from '../../../../../../src/layers/milkyWay/field/mapModel/data/mapStages.constants';
import type { MapStageContext } from '../../../../../../src/layers/milkyWay/field/mapModel/@types/MapStageContext';

it('keys the ISM map on what its bake reads, not on the whole geometry and look', () => {
  const [generator, network] = [{}, {}];
  const key = (outerRadius: number, starSize: number) =>
    MAP_STAGES.find((row) => row.name === 'ismMap')!.key({
      input: {
        galaxy: { radiusKpc: outerRadius, maps: { edge: {} } },
        look: {
          ismMap: { generator },
          network,
          dustDetail: 1,
          dustContrast: 1,
          stars: { size: starSize },
        },
      },
      dust: null,
    } as unknown as MapStageContext);
  expect(key(10, 2)).toEqual(key(10, 1));
  expect(key(11, 1)).not.toEqual(key(10, 1));
});
