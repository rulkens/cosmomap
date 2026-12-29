import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/light.wesl?static';

export const LIGHT_LAYOUTS = {
  lightSource: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'lightSource' }),
  meanTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'meanTerms' }),
  meanSolve: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'meanSolve' }),
  lightShape: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'lightShape' }),
  lightTake: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'lightTake' }),
  colourTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'colourTerms' }),
  colourSolve: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'colourSolve' }),
  colourApply: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'colourApply' }),
};
