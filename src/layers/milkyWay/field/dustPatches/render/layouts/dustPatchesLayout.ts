import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/dustPatches.wesl?static';

/** One layout for every entry of the module; each wave picks its uniform slot by offset. */
export const DUST_PATCHES_LAYOUT = bindGroupLayoutOf(SHADER, 0, {
  // One submit carries several waves, each with its own parameters.
  params: { hasDynamicOffset: true },
});
