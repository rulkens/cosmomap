import type { SplashError } from './SplashError';

/**
 * UseSplashReturn — the splash hook's public surface.
 *
 * `splashVisible` is the render gate App reads.  `blocked` reports whether
 * CTAs should be disabled (the engine is not drawing yet).  `error` is null
 * on the happy path; any non-null kind forces the error layout.
 *
 * `dismissExplore` dismisses the splash (marks it seen at the current version)
 * and reveals the app.
 */
export type UseSplashReturn = {
  splashVisible: boolean;
  blocked: boolean;
  error: SplashError | null;
  dismissExplore: () => void;
};
