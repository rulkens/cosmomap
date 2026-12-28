import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/flow.wesl?static';

export const FLOW_LAYOUTS = {
  flowOffsets: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'flowOffsets' }),
  flowMedian: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'flowMedian' }),
  flowTarget: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'flowTarget' }),
  flowBend: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'flowBend' }),
};
