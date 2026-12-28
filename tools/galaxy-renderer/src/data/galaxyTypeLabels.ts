import type { GALAXY_TYPES } from './galaxyTypes';

const elliptical = (n: number): string => `Elliptical E${n}`;

export const GALAXY_TYPE_LABELS: Readonly<Record<(typeof GALAXY_TYPES)[number], string>> = {
  Sa: 'Spiral Sa, tight',
  Sb: 'Spiral Sb',
  Sc: 'Spiral Sc, loose',
  SBa: 'Barred SBa, tight',
  SBb: 'Barred SBb',
  SBc: 'Barred SBc, loose',
  S0: 'Lenticular S0',
  Irr: 'Irregular',
  E0: 'Elliptical E0, round',
  E1: elliptical(1),
  E2: elliptical(2),
  E3: elliptical(3),
  E4: elliptical(4),
  E5: elliptical(5),
  E6: elliptical(6),
  E7: 'Elliptical E7, flat',
};
