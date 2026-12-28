import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';

// Unconditional: every category gets a cluster count/size/brightness triplet.
export const GLOB_SLIDERS: readonly GalaxySliderSpec[] = [
  { key: 'globularCount', label: 'Cluster count', format: (v) => String(v) },
  { key: 'globularSize', label: 'Cluster size' },
  { key: 'globularBright', label: 'Cluster brightness' },
];
