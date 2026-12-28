import { describe, expect, it, vi } from 'vitest';
import { milkyWayFieldCompute } from '../../../../../src/layers/milkyWay/field/computes/milkyWayFieldCompute';
import { FIELD_MODEL_ROW } from '../../../../../src/layers/milkyWay/field/data/fieldModelRow.constants';

vi.mock('../../../../../src/layers/milkyWay/field/data/fieldModelRow.constants', () => ({
  FIELD_MODEL_ROW: { encode: vi.fn() },
}));
vi.mock('../../../../../src/layers/milkyWay/field/present/milkyWayFieldAlpha', () => ({
  milkyWayFieldAlpha: () => 1,
}));
vi.mock('../../../../../src/layers/milkyWay/field/utils/deriveFieldView', () => ({
  deriveFieldView: () => ({}),
}));
vi.mock('../../../../../src/layers/milkyWay/field/utils/fieldRenderTargetsOf', () => ({
  fieldRenderTargetsOf: () => ({}),
}));
vi.mock('../../../../../src/layers/milkyWay/field/utils/spanTimestampWrites', () => ({
  spanTimestampWrites: () => undefined,
}));
vi.mock('../../../../../src/layers/milkyWay/cloud/render/milkyWayInverseModelCached', () => ({
  milkyWayInverseModelCached: () => undefined,
}));

/** One frame of the compute; how many frames it asked for. */
function framesAskedFor(windowUnfinished: boolean): number {
  vi.mocked(FIELD_MODEL_ROW.encode).mockReturnValue(windowUnfinished);
  const requestRender = vi.fn();
  const compute = milkyWayFieldCompute({ requestRender, fieldHost: {} } as never, {} as never);
  const ctx = {
    snapshot: {
      plans: { get: () => ({ tuning: {}, model: 'field', plan: {} }) },
      renderTargets: {},
    },
  };
  const state = { settings: { milkyWay: { field: { exposure: 1 } } } };
  compute.encode(
    {} as never,
    ctx as never,
    state as never,
    undefined as never,
    {} as never,
    1 as never,
  );
  return requestRender.mock.calls.length;
}

describe('milkyWayFieldCompute, render on demand', () => {
  // Without the request the loop sleeps and the dust near the eye stays half baked.
  it('asks for another frame while the camera window is filling, and then stops', () => {
    expect(framesAskedFor(true)).toBe(1);
    expect(framesAskedFor(false)).toBe(0);
  });
});
