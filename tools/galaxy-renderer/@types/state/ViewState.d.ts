import type { RenderSettings } from '../engine/RenderSettings';

/** The finished picture: what every model is shown through. */
export type ViewState = Pick<
  RenderSettings,
  | 'exposure'
  | 'bloom'
  | 'bloomThreshold'
  | 'whiteBalanceK'
  | 'tint'
  | 'saturation'
  | 'contrast'
  | 'vignette'
  | 'gammaEncode'
  | 'tonemap'
  | 'colourStrength'
>;
