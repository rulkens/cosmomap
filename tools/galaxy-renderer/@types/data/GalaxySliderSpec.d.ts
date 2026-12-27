import type { SliderDisplayed } from '../../../../packages/shared/src/@types/components/SliderDisplayed';
import type { GalaxySliderKey } from './GalaxySliderKey';

export type GalaxySliderSpec = {
  readonly key: GalaxySliderKey;
  readonly label: string;
  readonly format?: (value: number) => string;
  readonly displayed?: SliderDisplayed;
  readonly seedKey?: 'asymSeed' | 'clumpSeed' | 'waveSeed';
  /** Hover explainer, for the knobs whose label alone gets misread. */
  readonly info?: string;
};
