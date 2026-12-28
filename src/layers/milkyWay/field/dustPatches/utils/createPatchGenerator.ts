import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';
import type { PatchGenerator } from '../@types/PatchGenerator';
import { DUST_PATCHES_SETTLE_MS } from '../data/dustPatches.constants';

/**
 * `draft` answers a new request at once and `finish` follows, `onLanded` saying to ask again: at
 * once for another galaxy, after a quiet spell for an edit, so a drag shows drafts only. One finish
 * runs at a time and only the newest request's starts. It is told nothing of the one before, so a
 * link opened cold gets the maps the live edit made.
 */
export function createPatchGenerator(
  draft: (request: DrawnArmsRequest) => Promise<GeneratedMaps>,
  finish: (request: DrawnArmsRequest) => Promise<GeneratedMaps>,
  onLanded: () => void,
): PatchGenerator {
  let newest: { readonly key: string; readonly request: DrawnArmsRequest } | null = null;
  let drafted: { readonly key: string; readonly maps: Promise<GeneratedMaps | null> } | null = null;
  let held: { readonly key: string; readonly maps: GeneratedMaps } | null = null;
  // The key whose finish is waiting or running.
  let queued: string | null = null;
  // It answers null until another request is made: the reload a failure asks for would else loop.
  let failedKey: string | null = null;
  // Raised by `stop`: a finish from before then says nothing, however it ends.
  let era = 0;
  let running = Promise.resolve();
  // A draft paints on the same GPU the finish uses, so `stop` waits for it too.
  let drafting: Promise<unknown> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const fail = (key: string, error: unknown) => {
    failedKey = key;
    drafted = null;
    console.warn('galaxy maps could not be generated; keeping the stored maps', error);
    return null;
  };

  const start = (key: string, request: DrawnArmsRequest) => {
    const started = era;
    running = running.then(async () => {
      if (started !== era) return;
      if (newest?.key === key) {
        try {
          const maps = await finish(request);
          held = { key, maps };
          if (started !== era) return;
          if (newest.key === key) {
            queued = null;
            onLanded();
          }
        } catch (error) {
          if (started !== era) return;
          fail(key, error);
          queued = null;
          onLanded();
        }
      }
      if (queued === key) queued = null;
    });
  };

  const schedule = (
    request: DrawnArmsRequest,
    key: string,
    after: Promise<unknown> | null,
  ): void => {
    clearTimeout(timer);
    queued = key;
    if (!after) return start(key, request);
    const scheduled = era;
    void after.then(() => {
      if (scheduled !== era || queued !== key) return;
      timer = setTimeout(() => start(key, request), DUST_PATCHES_SETTLE_MS);
    });
  };

  return {
    async generate(request) {
      const key = JSON.stringify(request);
      const edit = newest?.request.galaxy === request.galaxy;
      newest = { key, request };
      if (failedKey === key) return null;
      failedKey = null;
      if (held?.key === key) return held.maps;
      if (drafted?.key !== key) {
        drafted = { key, maps: draft(request).catch((error) => fail(key, error)) };
        // The values are dropped: kept, each draft's maps would be held by the next one's chain.
        drafting = Promise.all([drafting, drafted.maps]).then(() => {});
      }
      const { maps } = drafted;
      if (queued !== key) schedule(request, key, edit ? maps : null);
      return maps;
    },
    finishing: () => queued !== null && queued === newest?.key,
    resume() {
      if (!newest) return;
      const { key, request } = newest;
      if (queued !== key && held?.key !== key && failedKey !== key) schedule(request, key, null);
    },
    stop() {
      clearTimeout(timer);
      era++;
      queued = null;
      return Promise.all([running, drafting]).then(() => {});
    },
  };
}
