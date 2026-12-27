import { VOLUME_UNIT_TO_MPC } from '@cosmomap/shared/src/data/volume/volumeUnitToMpc';
import type { Vec3 } from '@cosmomap/shared/src/@types/math/Vec3';
import type { Mat4 } from 'wgpu-matrix';
import type { NebulaBoxFrame } from '../../../@types/engine/NebulaBoxFrame';

/** The box frame of a unit cube's model matrix, in f64 from here on. */
export function nebulaBoxFrame(modelMatrix: Mat4): NebulaBoxFrame {
  const m = Array.from(modelMatrix);
  const column = (i: number): Vec3 => [m[i * 4]!, m[i * 4 + 1]!, m[i * 4 + 2]!];
  const unit = (v: Vec3): Vec3 => {
    const length = Math.hypot(...v);
    return [v[0] / length, v[1] / length, v[2] / length];
  };
  const edges = [column(0), column(1), column(2)] as const;
  const corner = column(3);
  const half = (row: number) => (edges[0][row]! + edges[1][row]! + edges[2][row]!) / 2;
  const centreMpc: Vec3 = [corner[0] + half(0), corner[1] + half(1), corner[2] + half(2)];
  const axes: [Vec3, Vec3, Vec3] = [unit(edges[0]), unit(edges[1]), unit(edges[2])];
  const sunAlong = (axis: Vec3) =>
    -(centreMpc[0] * axis[0] + centreMpc[1] * axis[1] + centreMpc[2] * axis[2]) /
    VOLUME_UNIT_TO_MPC.pc;
  return {
    centreMpc,
    axes,
    sunPc: [sunAlong(axes[0]), sunAlong(axes[1]), sunAlong(axes[2])],
  };
}
