import type { GalaxyLook } from '../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { ViewState } from '../../../@types/state/ViewState';
import { DEFAULT_VIEW_STATE } from '../../data/defaultViewState';
import { MAP_VIEW_BLOOM } from '../../data/mapViewBloom.constants';

/** The bloom a model is first shown with. A choice of model puts it back on. */
export function openingBloomOf(
  model: GalaxyLook['model'],
): Pick<ViewState, 'bloom' | 'bloomThreshold'> {
  const { bloom, bloomThreshold } = model === 'map' ? MAP_VIEW_BLOOM : DEFAULT_VIEW_STATE;
  return { bloom, bloomThreshold };
}
