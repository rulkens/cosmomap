import { describe, expect, it } from 'vitest';

import { lightGridOf } from '../../../../../../src/layers/milkyWay/field/lightGuide/utils/lightGridOf';
import { lineLightOf } from '../../../../../../src/layers/milkyWay/field/lightGuide/utils/lineLightOf';

const AZ = 24;
const RINGS = 16;
const flat = new Array<number>(AZ * RINGS).fill(128);
const guide = { az: AZ, rings: RINGS, rMin: 0.02, youngMax: 1, oldMax: 1, young: flat, old: flat };

describe('lineLightOf', () => {
  it.each([
    ['predicted', guide],
    ['measured', { ...guide, ha: flat, hii: [[0.3, 0.2, 0.25, 90]] as const }],
  ])('shares out all of the %s line light between cells and regions', (_, measured) => {
    const grid = lightGridOf(measured);
    const young = Float32Array.from(flat, (_, cell) => 1 + (cell % 7));
    const { cells, regions } = lineLightOf(measured, grid, young, null, 1, 10_000);
    const inCells = cells.reduce(
      (sum, v, cell) => sum + v * grid.cellArea(Math.floor(cell / AZ)),
      0,
    );
    expect(regions.length).toBeGreaterThan(0);
    expect(inCells + regions.reduce((sum, region) => sum + region.share, 0)).toBeCloseTo(1, 5);
  });
});
