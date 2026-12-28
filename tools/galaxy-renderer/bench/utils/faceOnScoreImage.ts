import type { DustScoreImage } from '../../@types/matcher/DustScoreImage';
import type { ViewPose } from '../../@types/engine/ViewPose';
import { orbitEye } from '../../src/engine/camera/orbitEye';
import { cross3 } from '../../../../packages/shared/src/utils/math/cross3';
import { normalize3 } from '../../../../packages/shared/src/utils/math/normalize3';

/** Half the camera's 45 degree vertical field of view (`createOrbitCameraInput`). */
const TAN_HALF_FOV = Math.tan(Math.PI / 8);
const SIZE = 768;

/**
 * A square screen-space column image re-projected onto the disc plane, columns along +x and rows
 * along +z as `dustColumnMapToScoreImage` lays a map out, so the two share a frame. `outerRadius`
 * is the disc's, in model units.
 */
export function faceOnScoreImage(
  screen: Float32Array,
  screenSize: number,
  pose: ViewPose,
  outerRadius: number,
): DustScoreImage {
  const target = pose.target ?? [0, 0, 0];
  const eye = orbitEye(pose.az, pose.el, pose.dist, target);
  const forward = normalize3([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const right = normalize3(cross3(forward, [0, 1, 0]));
  const up = cross3(right, forward);
  const column = new Float32Array(SIZE * SIZE);
  const centre = (SIZE - 1) / 2;
  const radius = centre - 2;
  const clamp = (v: number): number => Math.min(screenSize - 1, Math.max(0, v));
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const wx = ((col - centre) / radius) * outerRadius;
      const wz = ((row - centre) / radius) * outerRadius;
      if (Math.hypot(wx, wz) > outerRadius * 1.02) continue;
      const d = [wx - eye[0], -eye[1], wz - eye[2]];
      const depth = d[0]! * forward[0] + d[1]! * forward[1] + d[2]! * forward[2];
      const x = (d[0]! * right[0] + d[1]! * right[1] + d[2]! * right[2]) / (depth * TAN_HALF_FOV);
      const y = (d[0]! * up[0] + d[1]! * up[1] + d[2]! * up[2]) / (depth * TAN_HALF_FOV);
      const sx = clamp(((x + 1) / 2) * screenSize - 0.5);
      const sy = clamp(((1 - y) / 2) * screenSize - 0.5);
      const [x0, y0] = [Math.floor(sx), Math.floor(sy)];
      const [x1, y1] = [clamp(x0 + 1), clamp(y0 + 1)];
      const [fx, fy] = [sx - x0, sy - y0];
      const at = (px: number, py: number): number => screen[py * screenSize + px]!;
      column[row * SIZE + col] =
        (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) +
        (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy;
    }
  }
  return { width: SIZE, height: SIZE, column, centerX: centre, centerY: centre, radius };
}
