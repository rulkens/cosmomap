import { DUST_WEDGE_COUNT } from '../dustScore.constants';

/** Azimuthal wedge of an offset from the disc centre, 0 at +x, turning towards +y. */
export function wedgeOf(x: number, y: number): number {
  const turn = Math.atan2(y, x) / (2 * Math.PI);
  return Math.floor((turn < 0 ? turn + 1 : turn) * DUST_WEDGE_COUNT) % DUST_WEDGE_COUNT;
}
