import { describe, expect, it } from 'vitest';
import { measureRingWinding } from '../../../../../src/layers/milkyWay/field/guideFill/measureRingWinding';

const AZ = 192;
const RINGS = 64;
const RMIN = 0.02;

/** Two log-spiral arms turning `winding` radians per unit ln(radius). */
const spiral = (winding: number) =>
  Float32Array.from({ length: AZ * RINGS }, (_, cell) => {
    const lnR = Math.log(RMIN) * (1 - (Math.floor(cell / AZ) + 0.5) / RINGS);
    const angle = ((cell % AZ) / AZ) * 2 * Math.PI;
    return 1 + Math.cos(2 * (angle - winding * lnR));
  });

describe('measureRingWinding', () => {
  it('reads the winding and its sign through a missing sector', () => {
    const known = Uint8Array.from({ length: AZ * RINGS }, (_, cell) => (cell % AZ < 50 ? 0 : 1));
    for (const winding of [3, -2]) {
      const found = measureRingWinding(spiral(winding), known, AZ, RINGS, RMIN);
      expect(found.winding).toBeCloseTo(winding, 0);
      expect(found.score).toBeGreaterThan(0.9);
    }
  });

  it('scores nothing where nothing is measured', () => {
    const none = new Uint8Array(AZ * RINGS);
    expect(measureRingWinding(spiral(3), none, AZ, RINGS, RMIN)).toEqual({ winding: 0, score: 0 });
  });
});
