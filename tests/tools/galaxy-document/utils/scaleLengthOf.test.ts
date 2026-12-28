/** Risk: the readout describes maps nobody sees instead of the disc that is drawn. */
import { expect, it } from 'vitest';
import { scaleLengthOf } from '../../../../tools/galaxy-document/utils/scaleLengthOf';
import { barredGalaxy } from '../../../layers/milkyWay/document/barredGalaxy';

it('reads nothing off stored maps the picture is not made from', () => {
  // An invented spiral saved with another galaxy's maps: the arm painter paints over them.
  const borrowed = { kind: 'invented', from: 'donor' } as const;
  const galaxy = {
    ...barredGalaxy,
    sources: { ...barredGalaxy.sources, 'maps.old': borrowed },
  };
  expect(scaleLengthOf(barredGalaxy)).not.toBeNull();
  expect(scaleLengthOf(galaxy)).toBeNull();
});
