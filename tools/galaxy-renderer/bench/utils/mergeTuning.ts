/** `patch` over `base`: objects merge key by key, everything else (arrays too) replaces. */
export function mergeTuning<T>(base: T, patch: unknown): T {
  const isObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  if (!isObject(base) || !isObject(patch)) return patch as T;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) out[key] = mergeTuning(out[key], value);
  return out as T;
}
