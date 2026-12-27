import { MILKY_WAY_MODEL_SCALE } from '../../data/milkyWay/milkyWayModelScale';

/** A length in kpc as generator model units (one is 1 666.7 pc). */
export function unitsOfKpc(kpc: number): number {
  return kpc / (MILKY_WAY_MODEL_SCALE * 1e3);
}
