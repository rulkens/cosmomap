/** The drawn warps against the edge-on surveys' shares, and the Milky Way's side of the plane. */
import { describe, expect, it } from 'vitest';

import { mulberry32 } from '../../../../../packages/shared/src/utils/random/mulberry32';
import { mapWarpHeight } from '../../../../../src/layers/milkyWay/field/mapModel/shape/utils/mapWarpHeight';
import type { GalaxyDescription } from '../../../../../src/@types/galaxy/GalaxyDescription';
import { MEASURED_WARPS } from '../../../../../tools/galaxy-dust/measuredWarps.constants';
import { randomWarp } from '../../../../../tools/galaxy-renderer/src/data/randomWarp';

// The angle the surveys measure: to the faint tips, 1.4 disc radii out.
const tipDegrees = ({ warpStrength, warpStart }: ReturnType<typeof randomWarp>) => {
  const disc = {
    warpStrength,
    warpTwist: 0,
    outerRadius: 1,
    warpStartRadius: warpStart ?? 0,
  } as GalaxyDescription;
  return (Math.atan(mapWarpHeight(1.4, Math.PI / 2, disc) / 1.4) * 180) / Math.PI;
};
const drawn = (category: Parameters<typeof randomWarp>[1]) => {
  const rng = mulberry32(7);
  return Array.from({ length: 20_000 }, () => tipDegrees(randomWarp(rng, category))).sort(
    (a, b) => a - b,
  );
};

describe('randomWarp', () => {
  it('draws spirals mostly a few degrees and rarely big', () => {
    const degrees = drawn('spiral');
    const at = (share: number) => degrees[Math.floor(share * (degrees.length - 1))]!;
    expect(degrees.filter((d) => d < 2).length / degrees.length).toBeCloseTo(0.4, 1);
    expect(at(0.5)).toBeGreaterThan(2.3);
    expect(at(0.5)).toBeLessThan(3);
    expect(at(0.9)).toBeGreaterThan(3.7);
    expect(at(0.9)).toBeLessThan(4.6);
    expect(at(1)).toBeLessThanOrEqual(12.001);
  });

  it('leaves ellipticals and irregulars flat, and nearly every lenticular', () => {
    expect(drawn('elliptical').at(-1)).toBe(0);
    expect(drawn('irregular').at(-1)).toBe(0);
    expect(drawn('lenticular').filter((d) => d > 0).length / 20_000).toBeLessThan(0.07);
  });
});

describe('the Milky Way warp', () => {
  const { warpStrength, warpTwist, warpStart } = MEASURED_WARPS['milky-way'];
  // 12 units is 20 kpc.
  const geometry = {
    warpStrength,
    warpTwist,
    outerRadius: 12,
    warpStartRadius: 12 * warpStart,
  } as GalaxyDescription;
  const kpc = (radius: number, degrees: number) =>
    (mapWarpHeight(radius * 0.6, (degrees * Math.PI) / 180, geometry) * 20) / 12;

  it('rises north toward l=90 and dips south toward l=270, as the Cepheids do', () => {
    expect(kpc(15, 90)).toBeCloseTo(0.84, 1);
    expect(kpc(15, 270)).toBeCloseTo(-0.89, 1);
    expect(Math.abs(kpc(8.2, 180))).toBeLessThan(0.1);
  });

  it('runs straight past the disc edge rather than curling up', () => {
    expect(kpc(34, 90) - kpc(27, 90)).toBeLessThan(2);
  });
});
