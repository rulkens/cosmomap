import type { GalaxyOutline } from '../../../../../src/@types/galaxy/GalaxyOutline';
import type { TraceRootState } from '../../../@types/trace/TraceRootState';
import { drawingOfDoc } from './drawingOfDoc';

/** The bulge and bar on screen. */
export function selectCentre({ document }: TraceRootState): readonly GalaxyOutline[] {
  return drawingOfDoc(document.history.now, document.base).centre;
}
