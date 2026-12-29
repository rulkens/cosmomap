/**
 * nearestOrbitAnomaly — against a brute-force scan of the orbit, at the eyes where the trail's
 * precision depends on it.
 */

import { describe, expect, it } from 'vitest';

import { nearestOrbitAnomaly } from '../../../src/utils/orbit/nearestOrbitAnomaly';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';

const CENTRE: Vec3 = [3, -2, 1];
const major: Vec3 = [1, 0, 0];

function point(B: Vec3, E: number): Vec3 {
  return [0, 1, 2].map((i) => CENTRE[i]! + Math.cos(E) * major[i]! + Math.sin(E) * B[i]!) as Vec3;
}

function distance(eye: Vec3, B: Vec3, E: number): number {
  const p = point(B, E);
  return Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
}

function bruteForce(eye: Vec3, B: Vec3): number {
  let best = Infinity;
  for (let i = 0; i < 20_000; i++) best = Math.min(best, distance(eye, B, (i * Math.PI) / 10_000));
  return best;
}

describe('nearestOrbitAnomaly', () => {
  for (const eccentricity of [0, 0.9]) {
    const B: Vec3 = [
      0,
      Math.sqrt(1 - eccentricity ** 2) * 0.8,
      0.6 * Math.sqrt(1 - eccentricity ** 2),
    ];
    for (const offset of [1e-6, 1e-3, 0.05]) {
      it(`finds the nearest point, e = ${eccentricity}, eye ${offset} off the line`, () => {
        for (const E of [0, 0.03, 0.7, Math.PI / 2, 2.5, Math.PI, -1.2]) {
          const on = point(B, E);
          const eye: Vec3 = [on[0] + offset * 0.3, on[1] - offset * 0.5, on[2] + offset * 0.8];
          const found = distance(eye, B, nearestOrbitAnomaly(eye, CENTRE, major, B));
          // The scan's own step is coarser than a close eye's offset, so it only bounds from above.
          expect(found).toBeLessThanOrEqual(bruteForce(eye, B) + 1e-12);
          expect(found).toBeLessThanOrEqual(offset);
        }
      });
    }
  }

  it('returns a finite angle with the eye at the centre', () => {
    const eye: Vec3 = [...CENTRE];
    expect(Number.isFinite(nearestOrbitAnomaly(eye, CENTRE, major, [0, 0.4, 0]))).toBe(true);
  });
});
