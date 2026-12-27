import type { ViewPose } from './ViewPose';

/** What one bench's scene decides about its orbit camera: its size sets every one of these. */
export type OrbitCameraInputOptions = {
  readonly autoRotate: boolean;
  readonly start: ViewPose;
  readonly fovRad: number;
  readonly minDist: number;
  readonly maxDist: number;
  /** Radians of orbit per dragged CSS px. */
  readonly dragRate: number;
  /** Target shift per dragged CSS px, as a fraction of the distance. */
  readonly panRate: number;
  /** Exponent per unit of wheel `deltaY`. */
  readonly zoomRate: number;
  /** Auto-rotate speed, radians per second. */
  readonly spinRate: number;
};
