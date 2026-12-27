import type { History } from '../../../../src/@types/history/History';
import type { NebulaRecipe } from '../../../../src/@types/data/nebula/NebulaRecipe';

export type RecipeState = {
  /** The edited recipe and its undo steps; null until it has loaded. */
  readonly history: History<NebulaRecipe> | null;
  /** What `recipe.json` holds. */
  readonly saved: NebulaRecipe | null;
  /** The layer new points go to. */
  readonly layer: number;
  /** The picked point's index in that layer. */
  readonly point: number | null;
  /** True from a save until the next edit. */
  readonly justSaved: boolean;
  readonly error: string | null;
};
