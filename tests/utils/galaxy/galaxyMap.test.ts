import { describe, it, expect } from 'vitest';
import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import { decodeGalaxyMap } from '../../../src/utils/galaxy/decodeGalaxyMap';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { galaxyMapCodesOf } from '../../../src/utils/galaxy/galaxyMapCodesOf';
import { galaxyMapOfCodes } from '../../../src/utils/galaxy/galaxyMapOfCodes';

const POLAR: GalaxyMapGrid = { kind: 'polar', columns: 16, rings: 16, rMin: 0.05 };
const SQUARE: GalaxyMapGrid = { kind: 'square', size: 16 };

describe('galaxy map codec', () => {
  it('a scaled map is the same shape', () => {
    const values = Float32Array.from({ length: 256 }, (_, i) => (i % 37) + 1);
    const scaled = values.map((v) => 7 * v);
    expect(decodeGalaxyMap(encodeGalaxyMap(scaled, POLAR, 'light'), 'light')).toEqual(
      decodeGalaxyMap(encodeGalaxyMap(values, POLAR, 'light'), 'light'),
    );
  });

  it('the mean is by area, not by cell', () => {
    // Bright only in the inner ring, which covers far less of the disc than 1/16.
    const values = new Float32Array(256).fill(0.01);
    values.fill(1, 0, 16);
    const decoded = decodeGalaxyMap(encodeGalaxyMap(values, POLAR, 'light'), 'light');
    // By area, worked from the ring radii: each ring's middle squared, and the core as ring 0.
    const rings = Array.from({ length: 16 }, (_, i) => 0.05 ** (1 - (i + 0.5) / 16));
    const step = -Math.log(0.05) / 16;
    const areas = rings.map((r) => 2 * Math.PI * step * r * r);
    areas[0]! += Math.PI * 0.05 ** 2;
    const total = areas.reduce((a, b) => a + b);
    const mean = areas.reduce((sum, area, i) => sum + area * decoded[i * 16]!, 0) / total;
    expect(mean).toBeCloseTo(1, 5);
    const plain = decoded.reduce((a, b) => a + b) / decoded.length;
    expect(Math.abs(plain - 1)).toBeGreaterThan(0.5);
  });

  it('an empty map stays empty', () => {
    const decoded = decodeGalaxyMap(
      encodeGalaxyMap(new Float32Array(256), POLAR, 'light'),
      'light',
    );
    expect(decoded.every((v) => v === 0)).toBe(true);
  });

  it.each([POLAR, SQUARE])('codes survive a round trip on a $kind grid', (grid) => {
    const codes = Uint8Array.from({ length: 256 }, (_, i) => i);
    for (const kind of ['light', 'colour'] as const) {
      const values = decodeGalaxyMap({ grid, codes }, kind);
      // The mean is not stored: put back any one that keeps every value in range.
      const restored =
        kind === 'light' ? values : values.map((v) => v + (-0.2 - Math.min(...values)));
      expect(encodeGalaxyMap(restored, grid, kind).codes).toEqual(codes);
    }
  });
});

// A nucleus 200 times the median cell, the rest a smooth disc.
const PEAKED = Float32Array.from({ length: 256 }, (_, i) => (i === 0 ? 200 : 0.5 + i / 256));
const worstStep = (map: GalaxyMap) => {
  const decoded = decodeGalaxyMap(map, 'light');
  // Every cell against the value it came from, both by their own cell 1.
  return Math.max(
    ...decoded.map((v, i) => Math.abs(v / decoded[1]! / (PEAKED[i]! / PEAKED[1]!) - 1)),
  );
};

describe('a galaxy map in 16 bits', () => {
  it('keeps a disc under a nucleus 200 times its median within 1 %', () => {
    expect(worstStep(encodeGalaxyMap(PEAKED, POLAR, 'light'))).toBeGreaterThan(0.02);
    expect(worstStep(encodeGalaxyMap(PEAKED, POLAR, 'light', true))).toBeLessThan(0.001);
  });

  it('says so, and its codes survive a round trip', () => {
    const map = encodeGalaxyMap(PEAKED, POLAR, 'light', true);
    expect(map.codes).toBeInstanceOf(Uint16Array);
    expect(map.codes).toHaveLength(256);
    expect(galaxyMapOfCodes(galaxyMapCodesOf(map), POLAR)).toEqual(map);
  });

  it('stays in 8 bits while its codes are whole', () => {
    const map = galaxyMapOfCodes([0, 128, 255], { kind: 'square', size: 1 });
    expect(map.codes).toBeInstanceOf(Uint8Array);
    expect(Array.from(galaxyMapCodesOf(map))).toEqual([0, 128, 255]);
  });
});
