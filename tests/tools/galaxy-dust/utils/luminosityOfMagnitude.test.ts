import { describe, expect, it } from 'vitest';

import { luminosityOfMagnitude } from '../../../../tools/galaxy-dust/utils/luminosityOfMagnitude';

const entry = {
  id: 'g',
  distanceMpc: 10,
  band: 'r',
  foreground: 0,
  inclination: 0,
  from: '',
} as const;

describe('luminosityOfMagnitude', () => {
  it("the Milky Way's own magnitude is 1", () => {
    expect(luminosityOfMagnitude({ ...entry, magnitude: -21.77 + 30 }, 0.68)).toBeCloseTo(1);
  });

  it('extinction and tilt are light the galaxy has, and twice the distance is four times it', () => {
    const plain = luminosityOfMagnitude({ ...entry, magnitude: 9 }, 0.6);
    const dimmed = { ...entry, magnitude: 9.5, foreground: 0.2, inclination: 0.3 };
    expect(luminosityOfMagnitude(dimmed, 0.6)).toBeCloseTo(plain);
    expect(luminosityOfMagnitude({ ...entry, magnitude: 9, distanceMpc: 20 }, 0.6)).toBeCloseTo(
      4 * plain,
    );
  });
});
