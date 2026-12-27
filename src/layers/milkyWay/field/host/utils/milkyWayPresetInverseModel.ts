import { mat4 } from 'wgpu-matrix';
import { milkyWayInverseModelCached } from '../../../cloud/render/milkyWayInverseModelCached';

/**
 * World to a preset's disc frame: x image right, z image down, the Sun at the bottom and the
 * image seen from the north galactic pole. The app's model space is x toward the centre from
 * the Sun, z toward l = 90 (image left), so preset (x, z) = (-z, -x). That mirrors: model space
 * is left-handed in the world, the preset's frame is not.
 */
export function milkyWayPresetInverseModel(): Float32Array {
  // prettier-ignore
  const fromModel = new Float32Array([
    0, 0, -1, 0,
    0, 1, 0, 0,
    -1, 0, 0, 0,
    0, 0, 0, 1,
  ]);
  return mat4.multiply(fromModel, milkyWayInverseModelCached()) as Float32Array;
}
