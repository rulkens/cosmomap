import type { ViewPose } from '../../../../tools/@types/camera/ViewPose';

/** Where one named view puts the orbit camera, box coordinates in pc. */
export type NebulaViewCamera = {
  readonly pose: ViewPose;
  /** Vertical field of view. */
  readonly fovRad: number;
};
