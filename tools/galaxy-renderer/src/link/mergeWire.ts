import { isPlainObject } from './isPlainObject';

/** `diffWire`'s inverse: `patch` laid over `base`, `null` deleting. */
export function mergeWire(base: unknown, patch: unknown): unknown {
  if (!isPlainObject(patch)) return patch;
  const out: Record<string, unknown> = isPlainObject(base) ? { ...base } : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else out[key] = mergeWire(out[key], value);
  }
  return out;
}
