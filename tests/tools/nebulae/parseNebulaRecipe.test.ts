import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { parseNebulaRecipe } from '../../../tools/nebulae/parseNebulaRecipe';

const committed = () =>
  JSON.parse(readFileSync('data/nebulae/pillars-of-creation/recipe.json', 'utf8'));

describe('parseNebulaRecipe', () => {
  it('accepts the committed recipe as it is', () => {
    expect(parseNebulaRecipe(committed())).toEqual(committed());
  });

  it('names the bad field', () => {
    const recipe = committed();
    recipe.layers[1].points[0] = [1, 2];
    expect(() => parseNebulaRecipe(recipe)).toThrow('layers[1].points[0]');
  });

  it('refuses an image file that is a path', () => {
    const recipe = committed();
    recipe.image.file = '../../secret.jpg';
    expect(() => parseNebulaRecipe(recipe)).toThrow('image.file');
  });
});
