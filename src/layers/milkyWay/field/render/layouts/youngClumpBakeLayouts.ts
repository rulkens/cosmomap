import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../services/gpu/shaders/milkyWay/field/youngClumpBake.wesl?static';

/** One layout an entry point of the bake: each binds only what it reads and writes. */
export const YOUNG_CLUMP_BAKE_LAYOUTS = {
  shiftAlong: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'shiftAlong' }),
  shiftDown: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'shiftDown' }),
  halve: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'halve' }),
  sumPlanes: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'sumPlanes' }),
  total: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'total' }),
  encode: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'encode' }),
} as const;
