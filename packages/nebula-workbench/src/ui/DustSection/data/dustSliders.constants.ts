import type { DustSliderSpec } from '../../../../@types/ui/DustSliderSpec';

export const DUST_SLIDERS: readonly DustSliderSpec[] = [
  { key: 'peakPerPc', label: 'Peak, per pc', min: 1, max: 100, step: 0.5 },
  { key: 'maxHalfThicknessPc', label: 'Half thickness, pc', min: 0.01, max: 1, step: 0.01 },
  { key: 'seed', label: 'Seed', min: 0, max: 99, step: 1 },
];
