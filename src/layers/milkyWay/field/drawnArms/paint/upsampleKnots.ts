import { DRAWN_ARMS_SUB } from '../data/drawnArms.constants';

/** `values`, one per knot, read linearly at every point drawn along the curve. */
export function upsampleKnots(values: ArrayLike<number>): Float64Array {
  const out = new Float64Array((values.length - 1) * DRAWN_ARMS_SUB + 1);
  for (let i = 0; i < out.length; i++) {
    const at = i / DRAWN_ARMS_SUB;
    const low = Math.min(values.length - 2, Math.floor(at));
    out[i] = values[low]! + (values[low + 1]! - values[low]!) * (at - low);
  }
  return out;
}
