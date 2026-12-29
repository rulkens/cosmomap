import { useCallback, useMemo } from 'react';
import type { UseSplashReturn } from '../@types/splash/UseSplashReturn';
import type { SplashError } from '../@types/splash/SplashError';
import { CURRENT_SPLASH_VERSION } from '../state/ui/splashStorage';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { selectSplashVisible } from '../state/ui/selectors';
import { selectEngineStatus } from '../state/engine/selectors';
import { dismissSplash } from '../state/ui/uiSlice';

/**
 * The welcome screen's state: whether it is up (the `ui` slice, seeded by `buildInitialUiState`),
 * whether its buttons are blocked, its error, and `dismiss`.
 *
 * @note The buttons unblock as soon as the engine draws, not when the catalogs have loaded: Earth,
 * the opening view, needs none of them, and on a slow phone they take minutes.
 */
export function useSplash(): UseSplashReturn {
  const status = useAppSelector(selectEngineStatus);

  const splashVisible = useAppSelector(selectSplashVisible);
  const dispatch = useAppDispatch();

  const blocked = status.kind !== 'loading' && status.kind !== 'ready';

  const dismiss = useCallback(() => dispatch(dismissSplash(CURRENT_SPLASH_VERSION)), [dispatch]);

  // `cause` first: a machine-readable format-version mismatch needs no message matching. A browser
  // without `navigator.gpu` stops in main.tsx, so "WebGPU" here means the adapter or device failed,
  // and the rest is mostly a catalog fetch.
  const error = useMemo<SplashError | null>(() => {
    if (status.kind === 'error') {
      if (status.cause === 'format-version') {
        return { kind: 'data-version-mismatch', message: status.message };
      }
      if (/webgpu/i.test(status.message)) {
        return { kind: 'webgpu-init-failed', message: status.message };
      }
      return { kind: 'catalog-fetch-failed', message: status.message };
    }
    return null;
  }, [status]);

  return {
    splashVisible,
    blocked,
    error,
    dismiss,
  };
}
