import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ViewPose } from '../../@types/engine/ViewPose';
import { composeViewLink } from '../link/composeViewLink';
import { contentHash } from '../link/contentHash';
import { documentWireOf } from '../link/documentWireOf';
import { DEFAULT_DEBUG_STATE } from '../data/defaultDebugState';
import { DEFAULT_EXTRAS_STATE } from '../data/defaultExtrasState';
import { viewStateOf } from './document/viewStateOf';
import { useAppSelector, useAppStore } from './hooks';

/** How often the address catches up: often enough to copy, far under the browser's rate limit. */
const ADDRESS_INTERVAL_MS = 500;

/**
 * Keeps the address bar naming the current view. The camera lives in the engine and reports no
 * changes, so it is asked on a timer. `compose` gives the query and fragment now, null when unlinkable.
 */
export function useViewLink(getCamera: (() => ViewPose) | null): {
  readonly linkable: boolean;
  compose(): string | null;
} {
  const store = useAppStore();
  const source = useAppSelector((state) => state.ui.linkSource);
  // Memoised: a preset is large, and `compose` runs on a timer.
  const presetHash = useMemo(
    () => (source?.preset && source.json ? contentHash(source.json) : null),
    [source],
  );
  const [linkable, setLinkable] = useState(true);
  const compose = useCallback((): string | null => {
    const { view, debug, extras, compare, ui, document } = store.getState();
    const { loaded, linkSource } = ui;
    if (!getCamera || !linkSource || !loaded || !document.galaxy) return null;
    return composeViewLink({
      search: window.location.search,
      preset: linkSource.preset,
      invented: linkSource.invented,
      presetHash,
      base: documentWireOf({
        galaxy: loaded.galaxy,
        look: loaded.look,
        view: viewStateOf(loaded, document.look.model),
        debug: DEFAULT_DEBUG_STATE,
        extras: DEFAULT_EXTRAS_STATE,
      }),
      current: documentWireOf({
        galaxy: document.galaxy.now,
        look: document.look,
        view,
        debug,
        extras,
      }),
      camera: getCamera(),
      screen: {
        width: window.innerWidth,
        height: window.innerHeight,
        dpr: window.devicePixelRatio,
      },
      compare: compare.open,
    });
  }, [store, getCamera, presetHash]);

  useEffect(() => {
    // Before the engine is up the address is still the link being opened.
    if (!getCamera) return;
    const timer = setInterval(() => {
      const link = compose();
      setLinkable(link !== null);
      const next = link ?? '';
      if (next !== window.location.search + window.location.hash) {
        window.history.replaceState(null, '', next || window.location.pathname);
      }
    }, ADDRESS_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [getCamera, compose]);

  return { linkable, compose };
}
