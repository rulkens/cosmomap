import { DRAWN_ARMS_RIPPLE, DRAWN_ARMS_RMIN } from '../data/drawnArms.constants';

/**
 * A disc falling off with scale length `scale`, as a profile (knots even in ln r): `template`'s
 * small ripples on it, and its mean over the disc's area.
 */
export function exponentialProfile(template: readonly number[], scale: number): number[] {
  const last = template.length - 1;
  const radii = template.map((_, i) => DRAWN_ARMS_RMIN ** (1 - i / last));
  const shape = radii.map((r, i) => {
    const near = template.slice(Math.max(0, i - 2), i + 3);
    const local = near.reduce((sum, value) => sum + value, 0) / near.length;
    return DRAWN_ARMS_RIPPLE * (template[i]! - local) - r / scale;
  });
  const light = (profile: readonly number[]) =>
    profile.reduce((sum, value, i) => sum + Math.exp(value) * radii[i]! ** 2, 0);
  const lift = Math.log(light(template) / light(shape));
  return shape.map((value) => value + lift);
}
