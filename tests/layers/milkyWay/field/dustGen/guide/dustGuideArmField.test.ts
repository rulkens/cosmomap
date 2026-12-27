import { describe, expect, it } from 'vitest';
import { dustGuideArmField } from '../../../../../../src/layers/milkyWay/field/dustGen/guide/dustGuideArmField';

const node = { angle: 0, radius: 0.15, width: 0.02, gas: 1, clump: 1, contrast: 1 };
const RINGS = 64;
const AZ = 8;

describe('dustGuideArmField', () => {
  // A step here came out as a hard ring round the centre of every invented barred spiral.
  it('fades the bar hollow out instead of stepping', () => {
    const lane = { kind: 'barLane', parent: null, nodes: [node, { ...node, angle: 0.1 }] };
    const field = dustGuideArmField({ curves: [lane] } as never, AZ, RINGS, 0.02);
    const opposite = Array.from({ length: RINGS }, (_, ring) => field[ring * AZ + AZ / 2]!);
    expect(Math.min(...opposite)).toBeCloseTo(-0.8);
    const steps = opposite.slice(1).map((value, i) => Math.abs(value - opposite[i]!));
    expect(Math.max(...steps)).toBeLessThan(0.3);
  });

  // Tails that only replaced the hollow past a threshold drew a blocky disc edge in that ring.
  it('rises from the bar hollow onto a lane without a jump', () => {
    const lane = { kind: 'barLane', parent: null, nodes: [node, { ...node, angle: 0.1 }] };
    const field = dustGuideArmField({ curves: [lane] } as never, 192, RINGS, 0.02);
    expect(field.some((value) => value > -0.7 && value < 0)).toBe(true);
  });
});
