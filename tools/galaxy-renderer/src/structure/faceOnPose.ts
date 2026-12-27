import type { ViewPose } from '../../@types/engine/ViewPose';

/** As near straight down as the orbit camera goes. */
const DOWN = 1.5;

/** `pose` turned to look down the disc, `+x` to the right and `+z` down as in the trace view. */
export function faceOnPose(pose: ViewPose): ViewPose {
  return { ...pose, az: Math.PI / 2, el: DOWN };
}
