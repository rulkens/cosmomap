import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/lightMapLayer/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/lightMapLayer/fragment.wesl?static';

export const LIGHT_MAP_LAYER_LAYOUT = bindGroupLayoutOf([VS, FS], 0, {
  // 32-bit float: not filterable, read by textureLoad only.
  dustMapTex: { sampleType: 'unfilterable-float' },
});
