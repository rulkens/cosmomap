import { CAMERA_FOV } from './cameraFov.constants';

/** The share of the view's height a face-on disc takes when a galaxy is opened. */
const DISC_SHARE = 0.8;

/** The distance at which a disc of `outerRadius` fills that share. */
export function framingDistance(outerRadius: number): number {
  return outerRadius / (DISC_SHARE * Math.tan(CAMERA_FOV / 2));
}
