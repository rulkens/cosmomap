import type { AppStore } from '../../../@types/state/AppStore';
import { lookSaved, lookSaveFailed } from '../slices/lookSlice';
import { putNebulaFile } from './putNebulaFile';

/** Writes the edited look to `look.json`; the app picks it up on reload. */
export async function saveLook(store: AppStore): Promise<void> {
  const { id } = store.getState().nebula;
  const look = store.getState().look.edited;
  if (!id || !look) return;
  try {
    await putNebulaFile(id, 'look', look);
    store.dispatch(lookSaved(look));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    store.dispatch(lookSaveFailed(`Save failed: ${reason}`));
  }
}
