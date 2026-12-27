import type { OrbitCameraInputOptions } from '../../../@types/camera/OrbitCameraInputOptions';

/**
 * The galaxy bench's orbit camera, in generator units (the disc is 21 across).
 *
 * The distance floor is deep inside the disc, where sprites resolve into billboards, the regime
 * the app hits on descent; it works because the near plane tracks the distance. The ceiling is
 * set by the apparent-size fade band (edges at 12 / 8 px): apparent diameter is about
 * 25.35 * viewportHeight / dist, so at dpr 2 an 8 px disc is about 5700 units away. A 3000
 * ceiling would leave the band never firing on a retina display, and the far plane
 * (dist * 2 + 200) still contains the cloud at 8000.
 */
export const GALAXY_ORBIT_CAMERA: Omit<OrbitCameraInputOptions, 'autoRotate'> = {
  start: { az: 0.5, el: 1.05, dist: 31 },
  fovRad: (45 * Math.PI) / 180,
  minDist: 0.02,
  maxDist: 8000,
  dragRate: 0.006,
  panRate: 0.0016,
  zoomRate: 0.0018,
  spinRate: 0.12,
};
