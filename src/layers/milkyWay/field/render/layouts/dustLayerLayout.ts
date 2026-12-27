import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/dustMapLayer/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/dustMapLayer/fragment.wesl?static';

export const DUST_LAYER_LAYOUT = bindGroupLayoutOf([VS, FS], 0);
