import { DRAWN_ARMS_RMIN } from '../data/drawnArms.constants';

/**
 * A radial profile (knots even in ln r) stretched: what it held at radius `scale` x r is now at r.
 * Its ends hold their values.
 */
export function stretchedProfile(profile: readonly number[], scale: number): number[] {
  const step = -Math.log(DRAWN_ARMS_RMIN) / (profile.length - 1);
  return profile.map((_, i) => {
    const at = Math.min(profile.length - 1, Math.max(0, i + Math.log(scale) / step));
    const low = Math.min(profile.length - 2, Math.floor(at));
    return profile[low]! + (profile[low + 1]! - profile[low]!) * (at - low);
  });
}
