import type { OrbitCameraView } from './OrbitCameraView';
import type { ViewPose } from './ViewPose';

/** A bench's orbit camera and the pointer and wheel input that drives it. */
export type OrbitCameraInput = {
  /** Advance the damped camera and return this frame's resolved view. */
  update(dt: number, now: number): OrbitCameraView;
  setView(pose: Partial<ViewPose>, snap?: boolean): void;
  setAutoRotate(on: boolean): void;
  setInsets(left: number, right: number): void;
  getCamera(): ViewPose;
  /** Horizontal lens shift for the current insets, see `lensShift`. */
  shiftX(clientWidthPx: number): number;
  dispose(): void;
};
