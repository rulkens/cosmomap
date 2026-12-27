import type { MapQuality } from './MapQuality';

export type MapLook = {
  readonly dustContrast: number;
  // Also scales the dust layer's cloudiness in height (dustShapeBake), up to 1.
  readonly dustDetail: number;
  readonly network: boolean;
  readonly sharpen: boolean;
  readonly quality: MapQuality;
  // The single stars' points: `size` is the full width at half maximum in device
  // pixels, `brightness` a factor on their light.
  readonly stars: { readonly size: number; readonly brightness: number };
};
