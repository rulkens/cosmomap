import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import type { PointAddress } from '../../../@types/recipe/PointAddress';

/** The point closest to `at` and no further than `reach`, in image px; of equals, the one drawn last. */
export function nearestRecipePoint(
  layers: NebulaRecipe['layers'],
  at: { readonly x: number; readonly y: number },
  reach: number,
): PointAddress | null {
  let found: PointAddress | null = null;
  let best = reach;
  layers.forEach(({ points }, layer) =>
    points.forEach(([x, y], index) => {
      const away = Math.hypot(x - at.x, y - at.y);
      if (away > best) return;
      best = away;
      found = { layer, index };
    }),
  );
  return found;
}
