import type { NebulaEngineHandle } from '../../@types/engine/NebulaEngineHandle';
import type { AppState } from '../../@types/state/AppState';
import type { AppStore } from '../../@types/state/AppStore';
import { nebulaFailed, volumeShown } from './slices/nebulaSlice';

/**
 * The one place the store reaches the engine: a diff of each slice, the whole state on the first
 * run. Returns the disconnect.
 */
export function connectEngineBridge(store: AppStore, engine: NebulaEngineHandle): () => void {
  let prev: AppState | null = null;

  const sync = (): void => {
    const next: AppState = store.getState();
    const before = prev;
    // Before any call below: a dispatch from one re-enters here.
    prev = next;

    if (next.look.edited && next.look.edited !== before?.look.edited) {
      engine.setLook(next.look.edited);
    }
    if (next.post !== before?.post) engine.setPost(next.post);
    if (next.ui.viewNonce !== before?.ui.viewNonce) engine.setView(next.ui.view);
    if (next.ui.autoRotate !== before?.ui.autoRotate) engine.setAutoRotate(next.ui.autoRotate);

    const { id, choice, draftStamp } = next.nebula;
    const rebaked = choice === 'draft' && draftStamp !== before?.nebula.draftStamp;
    if (id && (id !== before?.nebula.id || choice !== before.nebula.choice || rebaked)) {
      const wanted = () => {
        const now = store.getState().nebula;
        return now.id === id && now.choice === choice;
      };
      engine.setVolume(id, choice).then(
        () => wanted() && store.dispatch(volumeShown(`${id}:${choice}`)),
        (error: unknown) =>
          wanted() &&
          store.dispatch(nebulaFailed(error instanceof Error ? error.message : String(error))),
      );
    }
  };

  sync();
  return store.subscribe(sync);
}
