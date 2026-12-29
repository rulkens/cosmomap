import { useMediaQuery } from './useMediaQuery';

/**
 * Whether the viewport is at or below the 768 px mobile breakpoint, which the app's stylesheets
 * repeat.
 */
export function useIsMobile(): boolean {
  return useMediaQuery('(max-width: 768px)');
}
