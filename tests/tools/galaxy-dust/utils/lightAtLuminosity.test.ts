import { describe, expect, it } from 'vitest';

import { lightAtLuminosity } from '../../../../tools/galaxy-dust/utils/lightAtLuminosity';

type Parts = Parameters<typeof lightAtLuminosity>[0];

const galaxy = {
  disc: { light: 6 },
  bulge: { light: 2 },
  bar: { light: 0 },
  halo: { light: 0 },
  dust: { meanAv: 1 },
} as unknown as Parts;

const totalOf = (g: Parts) => g.disc.light + g.bulge.light + g.bar.light + g.halo.light;

describe('lightAtLuminosity', () => {
  it('takes the measured dimming over the rule by A_V', () => {
    expect(totalOf(lightAtLuminosity(galaxy, 2, 1.5))).toBeCloseTo(3);
    expect(totalOf(lightAtLuminosity(galaxy, 2))).toBeCloseTo(4.6);
  });
});
