import { bindGroupLayoutOf } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VS from '../../../../../services/gpu/shaders/milkyWay/field/starPoints/vertex.wesl?static';
import FS from '../../../../../services/gpu/shaders/milkyWay/field/starPoints/fragment.wesl?static';

export const STAR_POINTS_LAYOUT = bindGroupLayoutOf([VS, FS], 0);
