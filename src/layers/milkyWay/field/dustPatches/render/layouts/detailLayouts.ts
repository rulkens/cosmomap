import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/detail.wesl?static';

export const DETAIL_LAYOUTS = {
  quiltTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'quiltTerms' }),
  quiltDetail: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'quiltDetail' }),
  flatDetail: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'flatDetail' }),
};
