import { describe, expect, it } from 'vitest';

import { inventIrregularLight } from '../../../../../../src/layers/milkyWay/field/guideDonor/utils/inventIrregularLight';
import type { GalaxyLightGuide } from '../../../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';

const SIZE = 32;
/** One bright patch off the centre. */
const patch = Array.from({ length: SIZE * SIZE }, (_, cell) =>
  Math.hypot((cell % SIZE) - 22, Math.floor(cell / SIZE) - 16) < 4 ? 200 : 0,
);
const donor: GalaxyLightGuide = {
  grid: 'square',
  az: SIZE,
  rings: SIZE,
  rMin: 0.02,
  youngMax: 1,
  young: patch,
  oldMax: 1,
  old: patch,
};
const light = (bytes: readonly number[]) => bytes.reduce((sum, byte) => sum + (byte / 255) ** 2, 0);

describe('inventIrregularLight', () => {
  it('turns the donor by the seed and keeps its light', () => {
    const one = inventIrregularLight([donor], 1);
    const two = inventIrregularLight([donor], 2);
    expect(one.young).not.toEqual(two.young);
    for (const turned of [one, two]) {
      expect(light(turned.young) / light(patch)).toBeCloseTo(1, 1);
    }
  });
});
