import { describe, expect, it } from 'vitest';
import type { MapBrightnessPart } from '../../../../../../../src/layers/milkyWay/field/mapModel/@types/MapBrightnessPart';
import { mapExposureOf } from '../../../../../../../src/layers/milkyWay/field/mapModel/utils/light/mapExposureOf';

// A bright dusty disc and a small bulge, near M51's own.
const PARTS: readonly MapBrightnessPart[] = [
  { light: 1.3, radial: 1.8, polar: 0.25, tau: 0.4, inDust: 0.27, floorSine: 0.05 },
  { light: 0.11, radial: 0.2, polar: 0.13, tau: 0, inDust: 0, floorSine: 1 },
];

/** From 31 units out, `tilt` radians over the disc plane, looking at the centre. */
const orbit = (tilt: number): number =>
  mapExposureOf(
    PARTS,
    [31 * Math.cos(tilt), 31 * Math.sin(tilt), 0],
    [-Math.cos(tilt), -Math.sin(tilt), 0],
  );

describe('mapExposureOf', () => {
  it('leaves a face-on view as it is, from either side', () => {
    expect(orbit(Math.PI / 2)).toBe(1);
    expect(orbit(-Math.PI / 2)).toBe(1);
  });

  it('falls steadily as the disc tilts', () => {
    const steps = Array.from({ length: 91 }, (_, degree) => orbit(((90 - degree) * Math.PI) / 180));
    steps.slice(1).forEach((value, i) => expect(value).toBeLessThanOrEqual(steps[i]!));
    expect(steps.at(-1)).toBeLessThan(0.4);
  });

  it('does not jump as the eye passes through the plane or into the disc', () => {
    let last = mapExposureOf(PARTS, [4, -1, 0], [-1, 0, 0]);
    for (let y = -1; y <= 1; y += 0.01) {
      const next = mapExposureOf(PARTS, [4, y, 0], [-1, 0, 0]);
      expect(Math.abs(next - last)).toBeLessThan(0.02);
      last = next;
    }
    last = mapExposureOf(PARTS, [10, 0.01, 0], [-1, 0, 0]);
    for (let x = 10; x >= -10; x -= 0.05) {
      const next = mapExposureOf(PARTS, [x, 0.01, 0], [-1, 0, 0]);
      expect(Math.abs(next - last)).toBeLessThan(0.06);
      last = next;
    }
  });
});
