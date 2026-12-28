import { isPlainObject } from './isPlainObject';

/**
 * What `current` changes about `base`, nested like them; `null` for a key that is gone.
 * `undefined` when nothing differs. An `undefined` value counts as absent, as in JSON.
 */
export function diffWire(base: unknown, current: unknown): unknown {
  if (base === current) return undefined;
  if (current === undefined) return null;
  if (isPlainObject(base) && isPlainObject(current)) {
    const out: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(base), ...Object.keys(current)])) {
      const change = diffWire(base[key], current[key]);
      if (change !== undefined) out[key] = change;
    }
    return Object.keys(out).length > 0 ? out : undefined;
  }
  if (Array.isArray(base) && Array.isArray(current) && base.length === current.length) {
    return base.every((item, i) => diffWire(item, current[i]) === undefined) ? undefined : current;
  }
  return current;
}
