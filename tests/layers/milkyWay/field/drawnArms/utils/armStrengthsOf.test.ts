/** Risk: a real galaxy's arm is measured off its own light, and is painted flat. */
import { describe, expect, it } from 'vitest';
import type { GalaxyMaps } from '../../../../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
import { armStrengthsOf } from '../../../../../../src/layers/milkyWay/field/drawnArms/utils/armStrengthsOf';
import { encodeGalaxyMap } from '../../../../../../src/utils/galaxy/encodeGalaxyMap';

const SIDE = 128;
const at = (i: number) => ((i + 0.5) * 2) / SIDE - 1;
const map = (light: (radius: number) => number) =>
  encodeGalaxyMap(
    Float32Array.from({ length: SIDE * SIDE }, (_, i) =>
      light(Math.hypot(at(i % SIDE), at(Math.floor(i / SIDE)))),
    ),
    { kind: 'square', size: SIDE },
    'light',
  );
const circle = (id: string, radius: number) => ({
  id,
  nodes: [0, 1, 2, 3].map((angle) => ({ angle, radius, width: 0.05, contrast: 0 })),
});

describe('armStrengthsOf', () => {
  it('reads a curve as its light over its ring, by angle', () => {
    // Light three times brighter on one half of the disc than on the other.
    const half = encodeGalaxyMap(
      Float32Array.from({ length: SIDE * SIDE }, (_, i) => (at(Math.floor(i / SIDE)) > 0 ? 3 : 1)),
      { kind: 'square', size: SIDE },
      'light',
    );
    const maps = {
      old: half,
      young: map(() => 1),
      curves: [circle('lit', 0.5)],
    } as unknown as GalaxyMaps;
    // the curve runs through angles 0..3, the lit half: 3 over a ring's mean of 2
    expect(armStrengthsOf(maps, 0).get('lit')).toBeCloseTo(0.5, 1);
  });
});
