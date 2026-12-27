import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import { nebulaAccumulationKey } from '../../../../../src/layers/nebulae/march/present/nebulaAccumulationKey';

const EYE: Vec3 = [1.349e-4, -1.6348e-3, -4.04e-4];
const LOOK = { exposure: 2, emissionScale: 1, extinctionScale: 1 };
const keyAt = (eye: Vec3) => nebulaAccumulationKey('medium', true, 1, 0, null, LOOK, eye);

describe('nebulaAccumulationKey', () => {
  // 20 AU: 8 px on gas 0.01 pc off, but under the quarter pixel `stillFrames` sees at 1 pc.
  it('a small move inside the nebula restarts the mean', () => {
    expect(keyAt([EYE[0] + 1e-10, EYE[1], EYE[2]])).not.toBe(keyAt(EYE));
  });

  it("an ulp of the eye's position does not", () => {
    expect(keyAt([EYE[0] + 5e-20, EYE[1], EYE[2]])).toBe(keyAt(EYE));
  });
});
