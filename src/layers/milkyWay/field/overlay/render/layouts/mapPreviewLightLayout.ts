import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import VS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/vertexLight.wesl?static';
import FS from '../../../../../../services/gpu/shaders/milkyWay/field/mapPreview/lightFragment.wesl?static';

export const MAP_PREVIEW_LIGHT_LAYOUT = bindGroupLayoutOf([VS, FS], 0);
