import type { Galaxy } from '../../../@types/galaxy/Galaxy';

/**
 * Whether a galaxy's picture is made from its recipe: its `maps.curves` and numbers, never a hand
 * edit of its arms. Measured maps, more than one column wide, are a picture already; a galaxy
 * without curves has no recipe.
 */
export function generatesMaps({ maps, sources }: Galaxy): boolean {
  const { grid } = maps.old;
  const measured =
    sources['maps.old']?.kind !== 'invented' && grid.kind === 'polar' && grid.columns > 1;
  return !measured && maps.curves.length > 0;
}
