import type { AppStore } from '../../../@types/state/AppStore';
import { recipeSaved, recipeSaveFailed } from '../slices/recipeSlice';

/** Writes the edited recipe to `recipe.json`. */
export async function saveRecipe(store: AppStore): Promise<void> {
  const { id } = store.getState().nebula;
  const recipe = store.getState().recipe.history?.now;
  if (!id || !recipe) return;
  try {
    const response = await fetch(`/api/nebula/${id}/recipe`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(recipe),
    });
    if (!response.ok) throw new Error(((await response.json()) as { error: string }).error);
    store.dispatch(recipeSaved(recipe));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    store.dispatch(recipeSaveFailed(`Save failed: ${reason}`));
  }
}
