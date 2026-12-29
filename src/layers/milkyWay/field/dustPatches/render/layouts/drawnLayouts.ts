import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/drawnMaps.wesl?static';

export const DRAWN_LAYOUTS = {
  barTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'barTerms' }),
  barSolve: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'barSolve' }),
  barApply: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'barApply' }),
  ringTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'ringTerms' }),
  ringOwn: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'ringOwn' }),
  ringWanted: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'ringWanted' }),
  ringSolve: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'ringSolve' }),
  ringApply: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'ringApply' }),
  litTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'litTerms' }),
  takeMax: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'takeMax' }),
  offTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'offTerms' }),
  codes: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'codes' }),
};
