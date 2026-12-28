/**
 * discTransmission — the renderer's own dust transmission of a face-on view, per cell of a
 * log-polar disc grid (rings major, radius 1 = the disc's edge), green then red: the light drawn
 * with its dust over the light drawn without. A light map divided by it draws as it was before.
 */
import { orbitEye } from '../../src/engine/camera/orbitEye';
import { cross3 } from '../../../../packages/shared/src/utils/math/cross3';
import { normalize3 } from '../../../../packages/shared/src/utils/math/normalize3';
import type { ViewPose } from '../../@types/engine/ViewPose';
import { linearSceneOf } from './linearSceneOf';
import type { ExposureStack } from '../../@types/bench/ExposureStack';

/** The light guide's grid, as `buildSharpLight.py` cuts it. */
export const TRANSMISSION_GRID = { az: 768, rings: 384, rMin: 0.02 } as const;
/** Half the camera's 45 degree vertical field of view (`createOrbitCameraInput`). */
export const TAN_HALF_FOV = Math.tan(Math.PI / 8);
// Under this scene light a cell is noise, and takes no correction.
const DARK = 0.002;
/** 1/T is capped at five: beyond it the light under the dust is the photo's noise. */
const LEAST = 0.2;
const SUPER = 2;

export function discTransmission(
  dusty: ExposureStack,
  clear: ExposureStack,
  size: number,
  pose: ViewPose,
  outerRadius: number,
): Float32Array {
  const eye = orbitEye(pose.az, pose.el, pose.dist, [0, 0, 0]);
  const forward = normalize3([-eye[0], -eye[1], -eye[2]]);
  const right = normalize3(cross3(forward, [0, 1, 0]));
  const up = cross3(right, forward);
  const scenes = [linearSceneOf(dusty), linearSceneOf(clear)];
  const { az, rings, rMin } = TRANSMISSION_GRID;
  const out = new Float32Array(2 * rings * az);
  const clamp = (v: number): number => Math.min(size - 1, Math.max(0, v));
  const sums = new Float64Array(4);
  for (let ring = 0; ring < rings; ring++) {
    for (let turn = 0; turn < az; turn++) {
      sums.fill(0);
      for (let i = 0; i < SUPER * SUPER; i++) {
        const radius =
          outerRadius * rMin ** (1 - (ring + (Math.floor(i / SUPER) + 0.5) / SUPER) / rings);
        const angle = (2 * Math.PI * (turn + ((i % SUPER) + 0.5) / SUPER)) / az;
        const d = [
          radius * Math.cos(angle) - eye[0],
          -eye[1],
          radius * Math.sin(angle) - eye[2],
        ] as const;
        const depth = d[0] * forward[0] + d[1] * forward[1] + d[2] * forward[2];
        const x = (d[0] * right[0] + d[1] * right[1] + d[2] * right[2]) / (depth * TAN_HALF_FOV);
        const y = (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / (depth * TAN_HALF_FOV);
        const sx = clamp(((x + 1) / 2) * size - 0.5);
        const sy = clamp(((1 - y) / 2) * size - 0.5);
        const [x0, y0] = [Math.floor(sx), Math.floor(sy)];
        const [x1, y1] = [clamp(x0 + 1), clamp(y0 + 1)];
        const [fx, fy] = [sx - x0, sy - y0];
        for (let k = 0; k < 4; k++) {
          const image = scenes[k >> 1]!;
          const channel = 1 - (k & 1); // green, then red
          const at = (px: number, py: number): number => image[(py * size + px) * 3 + channel]!;
          sums[k] =
            sums[k]! +
            (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) +
            (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy;
        }
      }
      // sums: dusty g, dusty r, clear g, clear r.
      for (let band = 0; band < 2; band++) {
        const under = sums[2 + band]! / (SUPER * SUPER);
        const t = under < DARK ? 1 : sums[band]! / sums[2 + band]!;
        out[(band * rings + ring) * az + turn] = Math.min(1, Math.max(LEAST, t));
      }
    }
  }
  return out;
}
