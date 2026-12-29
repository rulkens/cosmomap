import { DRAWN_ARMS_RINGS } from '../data/drawnArms.constants';

/** Knots spread evenly over ln radius, as one value per ring. */
export function ringsOf(knots: ArrayLike<number>): Float64Array {
  return Float64Array.from({ length: DRAWN_ARMS_RINGS }, (_, ring) => {
    const at = (ring * (knots.length - 1)) / (DRAWN_ARMS_RINGS - 1);
    const low = Math.min(knots.length - 2, Math.floor(at));
    return knots[low]! + (knots[low + 1]! - knots[low]!) * (at - low);
  });
}
