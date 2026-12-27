import { VOLUME_UNIT_TO_MPC } from '@cosmomap/shared/src/data/volume/volumeUnitToMpc';
import type { Vec2 } from '@cosmomap/shared/src/@types/math/Vec2';
import type { Vec3 } from '@cosmomap/shared/src/@types/math/Vec3';
import { computeForegroundViewProj } from '../../../../../src/utils/camera/projection/computeForegroundViewProj';
import { narrowMat4 } from '../../../../../src/utils/math/narrowMat4';
import type { NebulaBoxFrame } from '../../../@types/engine/NebulaBoxFrame';
import type { NebulaCameraMatrices } from '../../../@types/engine/NebulaCameraMatrices';

/** Below any distance the zoom reaches; the projection is reversed with no far plane. */
const NEAR_MPC = 1e-10;

/**
 * An orbit camera given in box coordinates (pc) to world matrices. `shiftNdcX` slides the view's
 * centre sideways without restretching it, so it stays clear of the panel.
 */
export function nebulaCameraMatrices(
  frame: NebulaBoxFrame,
  camera: { readonly eye: Vec3; readonly target: Vec3; readonly fovRad: number },
  sizePx: Vec2,
  shiftNdcX: number,
): NebulaCameraMatrices {
  const { centreMpc, axes } = frame;
  const toWorld = ([x, y, z]: Vec3): Vec3 => {
    const along = (i: number) =>
      centreMpc[i]! + (x * axes[0][i]! + y * axes[1][i]! + z * axes[2][i]!) * VOLUME_UNIT_TO_MPC.pc;
    return [along(0), along(1), along(2)];
  };
  const eyeMpc = toWorld(camera.eye);
  const tanUp = Math.tan(camera.fovRad / 2);
  const tanSide = (tanUp * sizePx[0]) / sizePx[1];
  const viewProj = computeForegroundViewProj({
    eyeMpc,
    targetMpc: toWorld(camera.target),
    up: axes[1],
    renderOrigin: [0, 0, 0],
    frustum: {
      tanLeft: -tanSide * (1 + shiftNdcX),
      tanRight: tanSide * (1 - shiftNdcX),
      tanDown: -tanUp,
      tanUp,
    },
    near: NEAR_MPC,
    far: 1,
    reversedZ: true,
  });
  return {
    viewProj: narrowMat4(viewProj),
    cameraPosWorld: eyeMpc,
    pxPerRad: sizePx[1] / (2 * tanUp),
  };
}
