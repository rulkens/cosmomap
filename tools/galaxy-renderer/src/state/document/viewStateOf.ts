import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import type { ViewState } from '../../../@types/state/ViewState';
import { DEFAULT_VIEW_STATE } from '../../data/defaultViewState';
import { openingBloomOf } from './openingBloomOf';

/**
 * The picture settings a document opens with; its camera is not one of them. `model` is the one on
 * screen, where that may no longer be the document's.
 */
export function viewStateOf(
  { view, look }: GalaxyDocument,
  model: GalaxyDocument['look']['model'] = look.model,
): ViewState {
  return {
    ...DEFAULT_VIEW_STATE,
    ...openingBloomOf(model),
    exposure: view?.exposure ?? DEFAULT_VIEW_STATE.exposure,
    colourStrength: view?.colourStrength ?? DEFAULT_VIEW_STATE.colourStrength,
    whiteBalanceK: view?.whiteBalanceK ?? DEFAULT_VIEW_STATE.whiteBalanceK,
    tint: view?.tint ?? DEFAULT_VIEW_STATE.tint,
    saturation: view?.saturation ?? DEFAULT_VIEW_STATE.saturation,
    contrast: view?.contrast ?? DEFAULT_VIEW_STATE.contrast,
    vignette: view?.vignette ?? DEFAULT_VIEW_STATE.vignette,
  };
}
