import { bindGroupLayoutOf } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/amounts.wesl?static';

export const AMOUNTS_LAYOUTS = {
  amountsSource: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'amountsSource' }),
  armRange: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'armRange' }),
  armHistogram: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'armHistogram' }),
  armStats: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'armStats' }),
  armTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'armTerms' }),
  armNorm: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'armNorm' }),
  envelope: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'envelope' }),
  streakLane: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'streakLane' }),
  usualSolve: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'usualSolve' }),
  shapeDust: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'shapeDust' }),
  discTerms: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'discTerms' }),
  squeeze: bindGroupLayoutOf(SHADER, 0, {}, { entry: 'squeeze' }),
};
