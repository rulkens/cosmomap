import type { SplashError } from './SplashError';

/**
 * The welcome screen's state from `useSplash`. `blocked`: the engine is not drawing yet. A non-null
 * `error` swaps the buttons for its message. `dismiss` closes the screen and marks it seen.
 */
export type UseSplashReturn = {
  splashVisible: boolean;
  blocked: boolean;
  error: SplashError | null;
  dismiss: () => void;
};
