import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import type { NebulaLook } from '../../../../../src/@types/data/nebula/NebulaLook';
import type { NebulaListing } from '../../../@types/plugin/NebulaListing';
import type { AppStore } from '../../../@types/state/AppStore';
import { lookLoaded } from '../slices/lookSlice';
import { nebulaFailed, nebulaListed } from '../slices/nebulaSlice';
import { recipeLoaded } from '../slices/recipeSlice';

/** Which nebulae the repo has, and the first one's saved look and recipe. */
export async function loadNebulae(store: AppStore): Promise<void> {
  const read = async (path: string): Promise<unknown> => {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response.json();
  };
  try {
    store.dispatch(nebulaListed((await read('/api/nebula')) as NebulaListing[]));
    const { id } = store.getState().nebula;
    if (!id) return;
    store.dispatch(lookLoaded((await read(`/api/nebula/${id}/look`)) as NebulaLook));
    store.dispatch(recipeLoaded((await read(`/api/nebula/${id}/recipe`)) as NebulaRecipe));
  } catch (error) {
    store.dispatch(nebulaFailed(error instanceof Error ? error.message : String(error)));
  }
}
