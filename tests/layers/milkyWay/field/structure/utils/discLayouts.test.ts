import { describe, expect, it } from 'vitest';
import { ISM_MAP_AZ } from '../../../../../../src/layers/milkyWay/field/ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../../../../../src/layers/milkyWay/field/ismMap/data/ismMapRings';
import { irregularLayout } from '../../../../../../src/layers/milkyWay/field/structure/utils/irregularLayout';
import { lenticularLayout } from '../../../../../../src/layers/milkyWay/field/structure/utils/lenticularLayout';
import { layoutDustGuide } from '../../../../../../src/layers/milkyWay/field/structure/utils/layoutDustGuide';

describe('galaxy disc layouts', () => {
  it('gives each irregular its own star-forming layout', () => {
    expect(irregularLayout(2).dust.blobs).not.toEqual(irregularLayout(3).dust.blobs);
  });

  it('empties the dust guide inside a cavity', () => {
    const base = irregularLayout(1);
    const disc = {
      ...base,
      holes: [{ x: 0.3, z: 0, radius: 0.1 }],
      dust: {
        ...base.dust,
        blobs: [{ x: 0, z: 0, major: 2, minor: 2, angle: 0, share: 1 }],
        lumpiness: 0,
        fray: 0,
      },
    };
    const { az, rings, column } = layoutDustGuide(disc);
    const at = (radius: number) =>
      column[Math.floor((1 - Math.log(radius) / Math.log(0.02)) * rings) * az]!;
    expect(at(0.3)).toBeLessThan(0.3 * at(0.6));
  });

  // The refiner doubles both axes together; a guide of another shape overflows its column.
  it.each([
    ['S0', lenticularLayout],
    ['Irr', irregularLayout],
  ])('gives the refiner a %s guide of the map’s shape', (_type, layout) => {
    const { az, rings } = layoutDustGuide(layout(1));
    const doublings = Math.log2(ISM_MAP_RINGS / rings);
    expect(Number.isInteger(doublings)).toBe(true);
    expect(az * 2 ** doublings).toBe(ISM_MAP_AZ);
  });
});
