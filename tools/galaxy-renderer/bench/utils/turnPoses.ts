import type { BenchPose } from '../../@types/bench/BenchPose';
import { orbitEye } from '../../src/engine/camera/orbitEye';
import type { ViewPose } from '../../@types/engine/ViewPose';

/**
 * The heading turning `stepDeg` a frame from `start`. With `eyeFixed` the eye stays put and the
 * target swings round it (rotation only); otherwise the eye orbits the target, as a drag does.
 */
export function turnPoses(
  start: ViewPose,
  stepDeg: number,
  frames: number,
  eyeFixed: boolean,
): BenchPose[] {
  const { el, dist } = start;
  const target = start.target ?? [0, 0, 0];
  const eye = orbitEye(start.az, el, dist, target);
  return Array.from({ length: frames }, (_unused, i) => {
    const az = start.az + (i * stepDeg * Math.PI) / 180;
    const arm = orbitEye(az, el, dist, [0, 0, 0]);
    return {
      name: `f${String(i).padStart(3, '0')}`,
      pose: {
        az,
        el,
        dist,
        target: eyeFixed ? [eye[0] - arm[0], eye[1] - arm[1], eye[2] - arm[2]] : target,
      },
    };
  });
}
