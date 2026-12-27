/** How many leaf values differ between `now` and `base`: the number of controls moved. */
export function countChanges(now: unknown, base: unknown): number {
  if (now === base) return 0;
  if (typeof now !== 'object' || typeof base !== 'object' || !now || !base) return 1;
  const a = now as Record<string, unknown>;
  const b = base as Record<string, unknown>;
  return Object.keys({ ...a, ...b }).reduce((sum, key) => sum + countChanges(a[key], b[key]), 0);
}
