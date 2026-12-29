/** Whether the viewer asked for less motion. False where there is no `window` or `matchMedia` (workers, tests). */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
