import { describe, expect, it } from 'vitest';
import { nebulaRotation } from '../../../tools/nebulae/utils/nebulaRotation';
import { rotateVec3ByQuat } from '../../../packages/shared/src/utils/math/rotateVec3ByQuat';
import { raDecDistToCartesian } from '../../../src/utils/math/raDecDistToCartesian';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

// The Pillars: seed row position and the image's roll. Webb's page: "North is 2.6° right of vertical".
const RA = 18.315328 * 15;
const DEC = -13.85175;
const ROLL = 2.6;
const toSky = (v: Vec3): Vec3 => rotateVec3ByQuat(nebulaRotation(RA, DEC, ROLL), v);
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const away = raDecDistToCartesian(RA, DEC, 1);
// A step of 90° in Dec or RA lands on the local north or east unit vector.
const north = raDecDistToCartesian(RA, DEC + 90, 1);
const east = raDecDistToCartesian(RA + 90, 0, 1);
const [x, y, z] = [toSky([1, 0, 0]), toSky([0, 1, 0]), toSky([0, 0, 1])];

describe('nebulaRotation', () => {
  it('points z from the nebula to the Sun, right-handed', () => {
    z.forEach((c, i) => expect(c).toBeCloseTo(-away[i]!, 9));
    expect(dot(x, x)).toBeCloseTo(1, 9);
    expect(dot(x, y)).toBeCloseTo(0, 9);
    // x × y = z, not −z.
    expect(x[1] * y[2] - x[2] * y[1]).toBeCloseTo(z[0], 9);
  });

  it("puts the box point at the distance on the seed row's position", () => {
    const at = toSky([0, 0, -1690]);
    raDecDistToCartesian(RA, DEC, 1690).forEach((c, i) => expect(at[i]).toBeCloseTo(c, 8));
  });

  it('leans north right of image up by the roll, with east to the left', () => {
    expect(dot(y, north)).toBeCloseTo(Math.cos((2.6 * Math.PI) / 180), 9);
    expect(dot(north, x)).toBeCloseTo(Math.sin((2.6 * Math.PI) / 180), 9);
    expect(dot(east, x)).toBeLessThan(-0.99);
  });
});
