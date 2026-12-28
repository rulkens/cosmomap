import { MILKY_WAY_GALAXY_PARAMS } from '../../../../src/data/milkyWay/milkyWayGalaxyParams';
import type { Invention } from '../../@types/link/Invention';
import { isPlainObject } from './isPlainObject';

/**
 * The galaxy a link from before documents means: its `set` holds generator knobs (`p`) over the
 * Milky Way's, which were drawn by Field. Undefined for any other link.
 */
export function oldInventionOf(set: string | null): Invention | undefined {
  let patch: unknown;
  try {
    patch = JSON.parse(set ?? '');
  } catch {
    return undefined;
  }
  if (!isPlainObject(patch) || !isPlainObject(patch.p) || !isPlainObject(patch.p.shared)) {
    return undefined;
  }
  const { type = MILKY_WAY_GALAXY_PARAMS.type } = patch.p;
  const { seed } = patch.p.shared;
  if (typeof type !== 'string' || typeof seed !== 'number') return undefined;
  return { hubbleType: type, seed, draw: {}, model: 'field' };
}
