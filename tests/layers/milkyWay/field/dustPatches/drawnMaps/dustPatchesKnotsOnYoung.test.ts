import { describe, expect, it } from 'vitest';
import { dustPatchesKnotsOnYoung } from '../../../../../../src/layers/milkyWay/field/dustPatches/drawnMaps/dustPatchesKnotsOnYoung';

describe('dustPatchesKnotsOnYoung', () => {
  it('moves a knot to the brightest young cell near it, and two knots to two cells', () => {
    const side = 64;
    const young = new Float32Array(side * side);
    young[34 * side + 34] = 2;
    young[30 * side + 30] = 1;
    // 6.4 kpc radius: 0.5 kpc reaches five cells
    const moved = dustPatchesKnotsOnYoung(
      [
        [0, 0, 1, 40],
        [0, 0, 0.5, 30],
      ],
      young,
      side,
      3.2,
    );
    const cell = ([x, z]: readonly number[]) => [((x! + 1) / 2) * side, ((z! + 1) / 2) * side];
    expect(cell(moved[0]!)).toEqual([34.5, 34.5]);
    expect(cell(moved[1]!)).toEqual([30.5, 30.5]);
    expect(moved[1]!.slice(2)).toEqual([0.5, 30]);
  });
});
