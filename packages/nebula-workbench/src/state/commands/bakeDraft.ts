import type { NebulaBakeMessage } from '../../../@types/plugin/NebulaBakeMessage';
import type { AppStore } from '../../../@types/state/AppStore';
import { bakeEnded, bakeFailed, bakeLine, bakeStarted } from '../slices/bakeSlice';
import { draftBaked, draftLost } from '../slices/nebulaSlice';

/**
 * Bakes the edited recipe into the draft folder and shows the draft. It runs until the bake ends
 * or something ends it in the store, which aborts the request and so the bake's process.
 */
export async function bakeDraft(store: AppStore): Promise<void> {
  const { id } = store.getState().nebula;
  const recipe = store.getState().recipe.history?.now;
  if (!id || !recipe || store.getState().bake.running) return;

  store.dispatch(bakeStarted(Date.now()));
  // The bake overwrites the last draft; the engine keeps the volume it holds.
  store.dispatch(draftLost(id));
  const abort = new AbortController();
  const unwatch = store.subscribe(() => {
    if (!store.getState().bake.running) abort.abort();
  });

  try {
    const response = await fetch(`/api/nebula/${id}/bake`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(recipe),
      signal: abort.signal,
    });
    if (!response.ok) throw new Error(((await response.json()) as { error: string }).error);
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    let pending = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw new Error('the bake ended without a result');
      const lines = (pending + value).split('\n');
      pending = lines.pop()!;
      for (const text of lines) {
        const message = JSON.parse(text) as NebulaBakeMessage;
        if ('error' in message) throw new Error(message.error);
        if ('done' in message) {
          unwatch();
          store.dispatch(bakeEnded());
          store.dispatch(draftBaked(id));
          return;
        }
        store.dispatch(bakeLine(message.line));
      }
    }
  } catch (error) {
    // A stop is not a failure.
    if (!abort.signal.aborted) {
      unwatch();
      store.dispatch(bakeFailed(error instanceof Error ? error.message : String(error)));
    }
  } finally {
    unwatch();
  }
}
