import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import type { PointAddress } from '../../../@types/recipe/PointAddress';
import type { RecipePoint } from '../../../@types/recipe/RecipePoint';

/** The recipe with one point moved, held inside the image and `zRangePc`. */
export function moveRecipePoint(
  recipe: NebulaRecipe,
  { layer, index }: PointAddress,
  [x, y, z]: RecipePoint,
): NebulaRecipe {
  const [width, height] = recipe.image.sizePx;
  const [far, near] = recipe.zRangePc;
  const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
  const moved: RecipePoint = [
    clamp(Math.round(x), 0, width),
    clamp(Math.round(y), 0, height),
    clamp(z, far, near),
  ];
  return {
    ...recipe,
    layers: recipe.layers.map((entry, i) =>
      i === layer
        ? { ...entry, points: entry.points.map((point, j) => (j === index ? moved : point)) }
        : entry,
    ),
  };
}
