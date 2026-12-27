import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';

/** An entropy-seeded draw for one click: the pure functions never own their entropy. */
export function freshRng(): () => number {
  return mulberry32((Math.random() * 1e9) | 0);
}
