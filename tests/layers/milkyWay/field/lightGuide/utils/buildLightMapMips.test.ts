import { describe, expect, it } from 'vitest';

import type { GalaxyLightGrid } from '../../../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGrid';
import {
  DUST_SCALE_RATIO,
  LIGHT_MAP_REACH,
  LIGHT_MAP_SIZE,
} from '../../../../../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { buildLightMapMips } from '../../../../../../src/layers/milkyWay/field/lightGuide/utils/buildLightMapMips';
import { discEndOf } from '../../../../../../src/layers/milkyWay/field/lightGuide/utils/discEndOf';
import { discEndWeight } from '../../../../../../src/layers/milkyWay/field/lightGuide/utils/discEndWeight';

const COLUMNS = 16;
const ROWS = 32;
/** A polar grid holding an exponential disc out to radius 1. */
// Only what the builder reads of a grid.
const grid = {
  columns: COLUMNS,
  rows: ROWS,
  wraps: true,
  at: (x: number, z: number): [number, number] => [
    ((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * COLUMNS,
    Math.hypot(x, z) * ROWS - 0.5,
  ],
};
const disc = new Float32Array(COLUMNS * ROWS * 3).map((_, i) =>
  Math.exp(-((Math.floor(i / 3 / COLUMNS) + 0.5) / ROWS) / 0.25),
);

describe('buildLightMapMips', () => {
  const mips = buildLightMapMips([disc, disc], grid as unknown as GalaxyLightGrid);
  const [map] = mips;
  const meanOf = (words: Uint32Array, layer = 0) => {
    // One layer's red, over its square.
    const side = Math.sqrt(words.length / 3);
    const red = words.subarray(layer * side * side, (layer + 1) * side * side);
    return (
      red.reduce((sum, word) => sum + 2 ** ((word >>> 27) - 24) * (word & 511), 0) / red.length
    );
  };
  const lightAt = (radius: number) => {
    const x = Math.floor((radius / (2 * LIGHT_MAP_REACH) + 0.5) * LIGHT_MAP_SIZE);
    const word = map![(LIGHT_MAP_SIZE / 2) * LIGHT_MAP_SIZE + x]!;
    return 2 ** ((word >>> 27) - 24) * ((word >>> 9) & 511);
  };
  const end = discEndOf();

  // Dust ending in a sharp ellipse while the light ran on left a clean skirt round the disc.
  it('lets the dust fall with the light past the measured edge', () => {
    for (let radius = end.from; radius < 1; radius += 0.02) {
      const light = lightAt(radius) / lightAt(end.from);
      const dust = discEndWeight(radius, end, DUST_SCALE_RATIO);
      expect(dust / light, `at ${radius.toFixed(2)}`).toBeGreaterThan(0.6);
      expect(dust / light, `at ${radius.toFixed(2)}`).toBeLessThan(2.5);
    }
  });

  it('has no light left to speak of where the dust grid cannot follow', () => {
    expect(lightAt(1.15) / lightAt(0.7)).toBeLessThan(0.003);
  });

  // A halving whose taps do not add to 1 over the edges dims or brightens every far view.
  it('keeps the mean light at every level', () => {
    for (const level of mips.slice(1)) {
      expect(meanOf(level) / meanOf(map!)).toBeCloseTo(1, 2);
      expect(meanOf(level, 2) / meanOf(map!)).toBeCloseTo(1, 2);
    }
  });

  // One bilinear read of a coarse level is square in the map's axes: a bright nucleus drew that
  // square's sides across a tilted disc.
  it('reads a bright point round in the layer the march takes the old light from', () => {
    const side = 512;
    const point = new Float32Array(side * side * 3);
    for (const y of [side / 2 - 1, side / 2]) {
      for (const x of [side / 2 - 1, side / 2])
        point.fill(1, (y * side + x) * 3, (y * side + x) * 3 + 3);
    }
    const square = {
      columns: side,
      rows: side,
      wraps: false,
      at: (x: number, z: number) => [((x + 1) / 2) * side - 0.5, ((z + 1) / 2) * side - 0.5],
    } as unknown as GalaxyLightGrid;
    const built = buildLightMapMips([point, point], square, 1);
    for (const level of [1, 2, 3]) {
      const across = LIGHT_MAP_SIZE >> level;
      // Bilinear, at `radius` texels of the level from the map's centre.
      const read = (angle: number, radius: number) => {
        const x = across / 2 - 0.5 + radius * Math.cos(angle);
        const y = across / 2 - 0.5 + radius * Math.sin(angle);
        const [x0, y0] = [Math.floor(x), Math.floor(y)];
        const at = (i: number, j: number) => {
          const word = built[level]![2 * across * across + j * across + i]!;
          return 2 ** ((word >>> 27) - 24) * (word & 511);
        };
        const [s, t] = [x - x0, y - y0];
        return (
          (at(x0, y0) * (1 - s) + at(x0 + 1, y0) * s) * (1 - t) +
          (at(x0, y0 + 1) * (1 - s) + at(x0 + 1, y0 + 1) * s) * t
        );
      };
      for (let radius = 0.25; radius < 2 ** level * 2; radius += 0.25) {
        const off = Math.abs(read(0, radius) - read(Math.PI / 4, radius)) / read(0, 0);
        expect(off, `level ${level}, ${radius} texels out`).toBeLessThan(0.07);
      }
    }
  });

  // A drawn galaxy's maps are square and end at its radius: unless the light map carries the disc
  // on, it ends there in a circle.
  it('carries a drawn disc on past its radius, on a square grid as on a polar one', () => {
    const side = 64;
    const cells = new Float32Array(side * side * 3);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const r = Math.hypot(((x + 0.5) / side) * 2 - 1, ((y + 0.5) / side) * 2 - 1);
        if (r < 1) cells.fill(Math.exp(-r / 0.25), (y * side + x) * 3, (y * side + x) * 3 + 3);
      }
    }
    const square = {
      columns: side,
      rows: side,
      wraps: false,
      at: (x: number, z: number) => [((x + 1) / 2) * side - 0.5, ((z + 1) / 2) * side - 0.5],
    } as unknown as GalaxyLightGrid;
    for (const [fields, shape] of [
      [cells, square],
      [disc, grid as unknown as GalaxyLightGrid],
    ] as const) {
      const [drawn] = buildLightMapMips([fields, fields], shape, 1);
      const at = (radius: number) => {
        const x = Math.floor((radius / (2 * LIGHT_MAP_REACH) + 0.5) * LIGHT_MAP_SIZE);
        const word = drawn![(LIGHT_MAP_SIZE / 2) * LIGHT_MAP_SIZE + x]!;
        return 2 ** ((word >>> 27) - 24) * ((word >>> 9) & 511);
      };
      expect(at(1.03) / at(0.9)).toBeGreaterThan(0.08);
      expect(at(1.2) / at(0.7)).toBeLessThan(0.003);
      // The dust goes no further than the light does.
      for (let radius = 0.92; radius < 1.15; radius += 0.03) {
        const light = at(radius) / at(0.9);
        expect(discEndWeight(radius, discEndOf(1), DUST_SCALE_RATIO) / light).toBeLessThan(2.5);
      }
    }
  });

  // Arm ends carried out whole drew thin arcs on the sky.
  it('lets the structure it carries past the radius fade to the ring’s mean', () => {
    const fine = 32;
    const side = 256;
    const cells = new Float32Array(side * side * 3);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const [px, z] = [((x + 0.5) / side) * 2 - 1, ((y + 0.5) / side) * 2 - 1];
        const r = Math.hypot(px, z);
        const value = Math.exp(-r / 0.25) * (1 + 0.8 * Math.cos(fine * Math.atan2(z, px)));
        if (r < 1) cells.fill(value, (y * side + x) * 3, (y * side + x) * 3 + 3);
      }
    }
    const square = {
      columns: side,
      rows: side,
      wraps: false,
      at: (x: number, z: number) => [((x + 1) / 2) * side - 0.5, ((z + 1) / 2) * side - 0.5],
    } as unknown as GalaxyLightGrid;
    const [drawn] = buildLightMapMips([cells, cells], square, 1);
    const contrast = (radius: number) => {
      const ring = Array.from({ length: 720 }, (_, i) => {
        const angle = (i / 720) * 2 * Math.PI;
        const [x, y] = [Math.cos(angle), Math.sin(angle)].map((v) =>
          Math.floor(((v * radius) / (2 * LIGHT_MAP_REACH) + 0.5) * LIGHT_MAP_SIZE),
        );
        const word = drawn![y! * LIGHT_MAP_SIZE + x!]!;
        return 2 ** ((word >>> 27) - 24) * ((word >>> 9) & 511);
      });
      const mean = ring.reduce((sum, v) => sum + v, 0) / ring.length;
      return Math.sqrt(ring.reduce((sum, v) => sum + (v - mean) ** 2, 0) / ring.length) / mean;
    };
    expect(contrast(1.12) / contrast(0.8)).toBeLessThan(0.25);
  });

  // Carried on from the ring's mean, the light rose again past the rim wherever the disc was
  // dimmer than that mean, and drew an oval round the galaxy.
  it.each([1, undefined])(
    'never brightens outward where the disc is dim (measured to %s)',
    (to) => {
      // Bright on the side away from +x, where the test reads.
      const lopsided = disc.map((value, i) => {
        const column = Math.floor(i / 3) % COLUMNS;
        return column >= COLUMNS / 4 && column < (3 * COLUMNS) / 4 ? 20 * value : value;
      });
      const [built] = buildLightMapMips(
        [lopsided, lopsided],
        grid as unknown as GalaxyLightGrid,
        to,
      );
      let before = Infinity;
      for (let radius = 0.6; radius < 1.25; radius += 0.02) {
        const x = Math.floor((radius / (2 * LIGHT_MAP_REACH) + 0.5) * LIGHT_MAP_SIZE);
        const word = built![(LIGHT_MAP_SIZE / 2) * LIGHT_MAP_SIZE + x]!;
        const light = 2 ** ((word >>> 27) - 24) * ((word >>> 9) & 511);
        expect(light, `at ${radius.toFixed(2)}`).toBeLessThanOrEqual(before * 1.01);
        before = light;
      }
    },
  );
});
