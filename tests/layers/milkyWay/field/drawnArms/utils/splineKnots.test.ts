/** Risk: the knots move, so the painter draws other arms than the ones its numbers were fitted on. */
import { describe, expect, it } from 'vitest';
import { splineKnots } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/splineKnots';

describe('splineKnots', () => {
  it('matches the pinned case over an angle that wraps', () => {
    const knots = splineKnots(
      [
        [3.0, 0.2, 0.03],
        [-2.9, 0.3, 0.05],
        [-1.6, 0.55, 0.08],
        [-0.4, 0.8, 0.04],
      ].map(([angle, radius, width]) => ({
        angle: angle!,
        radius: radius!,
        width: width!,
        contrast: 0.5,
      })),
    )!;
    // from netpaint's Python painter, since removed
    expect(knots.a).toHaveLength(21);
    for (const [i, a, u, w] of [
      [1, 3.11159, -1.49136, 0.03582],
      [10, 4.35006, -0.75316, 0.07231],
      [20, 5.88319, -0.22314, 0.04],
    ] as const) {
      expect(knots.a[i]).toBeCloseTo(a, 4);
      expect(knots.u[i]).toBeCloseTo(u, 4);
      expect(knots.w[i]).toBeCloseTo(w, 4);
    }
  });
});
