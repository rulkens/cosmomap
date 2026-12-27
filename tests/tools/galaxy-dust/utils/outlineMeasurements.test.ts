import { describe, expect, it } from 'vitest';

import { outlineMeasurements } from '../../../../tools/galaxy-dust/utils/outlineMeasurements';

const source = { kind: 'measured', from: 'x' } as const;

describe('outlineMeasurements', () => {
  it('turns a bar and a bulge outline into sizes in the galaxy radius, and no light', () => {
    const out = outlineMeasurements(
      [
        { a: 0.1, b: 0.1, angle: 0 },
        { a: 0.4, b: 0.08, angle: 1.2 },
      ],
      0.5,
      { 'bar.width': { value: 0.04, source }, 'bar.height': { value: 0.06, source } },
      'the outline',
    );

    expect(
      Object.fromEntries(Object.entries(out).map(([name, { value }]) => [name, value])),
    ).toEqual({
      'bulge.radius': 0.025,
      'bar.length': 0.2,
      'bar.width': 0.02,
      'bar.height': expect.closeTo(0.03),
      'bar.angle': 1.2,
    });
  });
});
