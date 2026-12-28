import type { SliderField } from '../../../packages/shared/src/@types/data/SliderField';

/** The film look's colour dial for the DebugPanel board. */
export const FILM_COLOUR_SLIDER_FIELDS: readonly SliderField<'colourStrength'>[] = [
  {
    key: 'colourStrength',
    label: 'Galaxy colour',
    min: 1,
    max: 3,
    step: 0.05,
    format: (v) => v.toFixed(2),
    title: 'Map model’s Milky Way colour while the film look is on: 1 is measured, 2 is cinematic.',
  },
];
