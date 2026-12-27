import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { TraceRootState } from '../../../@types/trace/TraceRootState';
import { drawingOfDoc } from './drawingOfDoc';

/** The curves on screen. */
export function selectCurves({ document }: TraceRootState): readonly GalaxyArmCurve[] {
  return drawingOfDoc(document.history.now, document.base).arms;
}
