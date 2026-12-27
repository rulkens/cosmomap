import type { LookSliderSpec } from '../../../../@types/ui/LookSliderSpec';

/** `look.json`'s three numbers, in file order. */
export const LOOK_SLIDERS: readonly LookSliderSpec[] = [
  { key: 'exposure', label: 'Exposure' },
  { key: 'emissionScale', label: 'Emission scale' },
  {
    key: 'extinctionScale',
    label: 'Extinction scale',
    info: 'Changes how much the dust hides, not the baked shadows.',
  },
];
