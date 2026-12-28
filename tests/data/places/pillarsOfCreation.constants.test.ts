/** The nebula's band and its bake both read the seed row; the place must not drift from it. */

import { describe, expect, it } from 'vitest';

import structureSeed from '../../../data/seeds/structure_anchors.seed.json';
import { PILLARS_OF_CREATION_ANCHOR } from '../../../src/data/places/pillarsOfCreation.constants';
import { SCALE_UNITS } from '../../../src/data/scaleUnits';
import { raDecDistToCartesian } from '../../../src/utils/math/raDecDistToCartesian';

describe('PILLARS_OF_CREATION_ANCHOR', () => {
  it('the place sits where the seed row says', () => {
    const row = structureSeed.find((e) => e.id === 'pillars-of-creation')!;
    const { positionMpc } = PILLARS_OF_CREATION_ANCHOR;
    const expected = raDecDistToCartesian(
      row.raHours * 15,
      row.decDeg,
      row.distance.value * SCALE_UNITS.PC_TO_MPC,
    );

    expect(Math.hypot(...positionMpc) / SCALE_UNITS.PC_TO_MPC).toBeCloseTo(1690, 9);
    positionMpc.forEach((v, a) => expect(Math.abs(v - expected[a]!)).toBeLessThan(1e-12));
  });
});
