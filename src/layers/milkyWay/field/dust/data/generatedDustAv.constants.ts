import type { GalaxyCategory } from '../../../../../@types/galaxy/GalaxyCategory';

/** Mean face-on A_V of a generated dust map's disc, mag (interarm ~0.2, arms ~1 in a spiral). */
export const GENERATED_DUST_AV: Readonly<Record<GalaxyCategory, number>> = {
  spiral: 0.45,
  barred: 0.45,
  irregular: 0.25,
  lenticular: 0.1,
  elliptical: 0.05,
};

/** Magnitudes of extinction per unit optical depth, 2.5 log10(e). */
export const MAG_PER_TAU = 1.0857;
