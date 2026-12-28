import { DRAWN_ARMS_RINGS, DRAWN_ARMS_RMIN } from '../data/drawnArms.constants';

const SPAN = -Math.log(DRAWN_ARMS_RMIN);

/** Where radius `r` falls among the rings: the one below, and how far to the next. */
export function ringPlace(r: number): { readonly low: number; readonly part: number } {
  const at = (1 + Math.log(Math.max(DRAWN_ARMS_RMIN, r)) / SPAN) * DRAWN_ARMS_RINGS - 0.5;
  const ring = Math.min(DRAWN_ARMS_RINGS - 1, Math.max(0, at));
  const low = Math.min(DRAWN_ARMS_RINGS - 2, Math.floor(ring));
  return { low, part: ring - low };
}
