import type { ViewState } from '../../@types/state/ViewState';
import { DEFAULT_RENDER_SETTINGS } from './defaultRenderSettings';

const d = DEFAULT_RENDER_SETTINGS;

export const DEFAULT_VIEW_STATE: ViewState = {
  exposure: d.exposure,
  bloom: d.bloom,
  bloomThreshold: d.bloomThreshold,
  whiteBalanceK: d.whiteBalanceK,
  tint: d.tint,
  saturation: d.saturation,
  contrast: d.contrast,
  vignette: d.vignette,
  gammaEncode: d.gammaEncode,
  tonemap: d.tonemap,
  colourStrength: d.colourStrength,
};
