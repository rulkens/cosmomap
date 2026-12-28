import { diffWire } from './diffWire';
import { isPlainObject } from './isPlainObject';

/** The paths of `patch` that `result` does not hold as written. */
export function ignoredKeys(patch: unknown, result: unknown, path = ''): string[] {
  if (isPlainObject(patch) && (result === undefined || isPlainObject(result))) {
    return Object.entries(patch).flatMap(([key, value]) =>
      ignoredKeys(value, result?.[key], path ? `${path}.${key}` : key),
    );
  }
  const held = patch === null ? result === undefined : diffWire(patch, result) === undefined;
  return held ? [] : [path];
}
