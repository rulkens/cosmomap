import type { ViewSliderKey } from '../../@types/data/ViewSliderKey';

/** The picture's sliders, and what a link may set them to. `tonemap` is a choice, not a slider. */
export const VIEW_RANGES: Readonly<
  Record<ViewSliderKey, { readonly min: number; readonly max: number }>
> = {
  exposure: { min: 0.1, max: 4 },
  bloom: { min: 0, max: 2 },
  bloomThreshold: { min: 0, max: 10 },
  whiteBalanceK: { min: 3000, max: 10000 },
  tint: { min: -1, max: 1 },
  saturation: { min: 0.6, max: 1.6 },
  contrast: { min: 0.6, max: 1.6 },
  vignette: { min: 0, max: 1 },
  colourStrength: { min: 1, max: 3 },
};
