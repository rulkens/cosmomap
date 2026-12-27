import type { NebulaLook } from '../../src/@types/data/nebula/NebulaLook';

/** A `look.json` body, or a throw that names the bad field. */
export function parseNebulaLook(value: unknown): NebulaLook {
  const look = (value ?? {}) as Record<string, unknown>;
  for (const field of ['exposure', 'emissionScale', 'extinctionScale']) {
    const n = look[field];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) {
      throw new Error(`look.${field}: expected a number of 0 or more`);
    }
  }
  return value as NebulaLook;
}
