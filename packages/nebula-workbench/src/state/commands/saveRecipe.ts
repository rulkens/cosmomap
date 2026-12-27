import type { AppStore } from '../../../@types/state/AppStore';
import { recipeSaved, recipeSaveFailed } from '../slices/recipeSlice';
import { putNebulaFile } from './putNebulaFile';

/** Writes the edited recipe to `recipe.json`. */
export async function saveRecipe(store: AppStore): Promise<void> {
  const { id } = store.getState().nebula;
  const recipe = store.getState().recipe.history?.now;
  if (!id || !recipe) return;
  try {
    await putNebulaFile(id, 'recipe', recipe);
    store.dispatch(recipeSaved(recipe));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    store.dispatch(recipeSaveFailed(`Save failed: ${reason}`));
  }
}
