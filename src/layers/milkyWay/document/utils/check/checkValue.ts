import type { ValueCheck } from '../../@types/ValueCheck';
import { failCheck } from './failCheck';

/**
 * `value` against a shape, a sample of what is wanted: 0 a finite number, '' a string, false a
 * boolean, a one-item array a list of that item, an object every key of it, a function its own check.
 */
export function checkValue(value: unknown, shape: unknown, path: string): void {
  if (typeof shape === 'function') return (shape as ValueCheck)(value, path);
  if (value === undefined) failCheck(path, 'missing');
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) failCheck(path, 'a list expected');
    if (shape.length > 0) {
      value.forEach((item, i) => checkValue(item, shape[0], `${path}[${i}]`));
    }
    return;
  }
  if (typeof shape === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      failCheck(path, 'an object expected');
    }
    for (const [key, inner] of Object.entries(shape as object)) {
      checkValue((value as Record<string, unknown>)[key], inner, path ? `${path}.${key}` : key);
    }
    return;
  }
  if (typeof value !== typeof shape)
    failCheck(path, `a ${typeof shape} expected, ${String(value)} found`);
  if (typeof shape === 'number' && !Number.isFinite(value)) failCheck(path, 'not a finite number');
}
