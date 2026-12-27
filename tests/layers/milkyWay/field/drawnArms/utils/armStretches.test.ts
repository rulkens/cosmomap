/** Risk: a radius no galaxy has hangs the tab in the walk along an arm. */
import { expect, it } from 'vitest';
import { armStretches } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/armStretches';

it('ends for a radius no galaxy has', () => {
  const node = { angle: 0, radius: 0.5, width: 0.1, contrast: 1 };
  const arms = [{ id: 'a', nodes: [node, { ...node, angle: 1 }] }];
  for (const radiusKpc of [-10, 1e300, Infinity]) {
    expect(armStretches({ arms, seed: 1, radiusKpc } as never)).toEqual([]);
  }
});
