import type { ValueCheck } from '../../@types/ValueCheck';
import { failCheck } from './failCheck';

export function oneOf(...values: readonly unknown[]): ValueCheck {
  return (value, path) => {
    if (!values.includes(value)) {
      failCheck(path, `one of ${values.join(', ')} expected, ${String(value)} found`);
    }
  };
}
