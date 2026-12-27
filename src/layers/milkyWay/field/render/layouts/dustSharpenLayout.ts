import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/dustSharpen/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/dustSharpen/fragment.wesl?static';

export const DUST_SHARPEN_LAYOUT = bindGroupLayoutOf([VS, FS], 0);
