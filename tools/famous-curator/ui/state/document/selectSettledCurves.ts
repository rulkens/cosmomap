import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { TraceRootState } from '../../../@types/trace/TraceRootState';
import { drawingOfDoc } from './drawingOfDoc';
import { selectSettledDoc } from './selectSettledDoc';

export function selectSettledCurves(state: TraceRootState): readonly GalaxyArmCurve[] {
  return drawingOfDoc(selectSettledDoc(state), state.document.base).arms;
}
