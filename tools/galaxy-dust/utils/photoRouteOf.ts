import type { GalaxyPhotoRoute } from '../@types/GalaxyPhotoRoute';

/** A disc that looks flatter than this (tilted over about 65 degrees) cannot be laid out flat. */
const STEEPEST_AXIS_RATIO = 0.45;

/**
 * By numbers alone: an elliptical, or a lenticular with neither arms nor bar that shows no flat
 * disc, is a spheroid.
 * `axisRatios` are every one stated for the outline; the flattest says most about the tilt, as a
 * bulge or halo only rounds the others.
 */
export function photoRouteOf(galaxy: {
  readonly hubbleType: string;
  readonly axisRatios: readonly number[];
  readonly arms: number;
  readonly barred: boolean;
}): GalaxyPhotoRoute {
  const { hubbleType, axisRatios, arms, barred } = galaxy;
  if (/^E/.test(hubbleType)) return 'spheroid';
  if (Math.min(1, ...axisRatios) < STEEPEST_AXIS_RATIO) return 'inclined';
  return /^S0/.test(hubbleType) && arms === 0 && !barred ? 'spheroid' : 'survey';
}
