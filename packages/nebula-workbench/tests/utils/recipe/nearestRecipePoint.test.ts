import { describe, expect, it } from 'vitest';

import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import { nearestRecipePoint } from '../../../src/utils/recipe/nearestRecipePoint';

const layer = (name: string, points: [number, number, number][]) =>
  ({ name, basis: 'measured', points }) as unknown as NebulaRecipe['layers'][number];
const LAYERS = [
  layer('under', [
    [100, 100, 0],
    [200, 100, 0],
  ]),
  layer('over', [[100, 100, 1]]),
];

describe('nearestRecipePoint', () => {
  it('takes the closest point within reach, the one drawn on top of equals', () => {
    expect(nearestRecipePoint(LAYERS, { x: 190, y: 100 }, 24)).toEqual({ layer: 0, index: 1 });
    expect(nearestRecipePoint(LAYERS, { x: 101, y: 100 }, 24)).toEqual({ layer: 1, index: 0 });
  });

  it('takes none beyond reach', () => {
    expect(nearestRecipePoint(LAYERS, { x: 150, y: 100 }, 24)).toBeNull();
  });
});
