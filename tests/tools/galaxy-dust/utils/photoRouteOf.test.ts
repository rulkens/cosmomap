import { describe, expect, it } from 'vitest';

import { photoRouteOf } from '../../../../tools/galaxy-dust/utils/photoRouteOf';

const galaxy = { hubbleType: 'Sc', axisRatios: [0.9], arms: 2, barred: false };

describe('photoRouteOf', () => {
  it('lays a photo flat only for a disc that shows its face', () => {
    expect(photoRouteOf(galaxy)).toBe('survey');
    // One outline rounded by a bulge does not outvote the flat one.
    expect(photoRouteOf({ ...galaxy, axisRatios: [0.6, 0.3] })).toBe('inclined');
  });

  it('gives no disc to an elliptical, or to a lenticular with neither arms nor bar', () => {
    expect(photoRouteOf({ ...galaxy, hubbleType: 'E3' })).toBe('spheroid');
    expect(photoRouteOf({ ...galaxy, hubbleType: 'S0', arms: 0 })).toBe('spheroid');
    // M102: a flat lenticular keeps its disc.
    expect(photoRouteOf({ hubbleType: 'S0', arms: 0, barred: false, axisRatios: [0.43] })).toBe(
      'inclined',
    );
    expect(photoRouteOf({ ...galaxy, hubbleType: 'S0', arms: 0, barred: true })).toBe('survey');
  });
});
