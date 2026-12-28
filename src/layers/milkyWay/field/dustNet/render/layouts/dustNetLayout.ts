import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustNet/dustNet.wesl?static';

/** One layout for every pass of the module; each dispatch picks its uniform slot by offset. */
export const DUST_NET_LAYOUT = bindGroupLayoutOf(SHADER, 0, {
  // One submit carries several dispatches, each with its own parameters.
  params: { hasDynamicOffset: true },
});
