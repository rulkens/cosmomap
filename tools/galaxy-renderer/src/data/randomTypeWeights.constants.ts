/**
 * How often Randomize draws each Hubble type: about 70% spirals (half barred), 15% lenticular,
 * 10% elliptical, 5% irregular, as among bright galaxies. The Revised Shapley-Ames Catalog holds
 * E 14%, S0 15%, spirals 68% and Sm/Im 2% (Sandage & Tammann 1981, p. 91, as tabulated in
 * arXiv:astro-ph/0405381, table 1), whose Sa : Sb : Sc splits the spirals here. Bars are taken as
 * half, above that catalog's quarter, for those only the infrared shows.
 */
export const RANDOM_TYPE_WEIGHTS: ReadonlyArray<readonly [string, number]> = [
  ['Sa', 0.067],
  ['Sb', 0.115],
  ['Sc', 0.168],
  ['SBa', 0.067],
  ['SBb', 0.115],
  ['SBc', 0.168],
  ['E0', 0.017],
  ['E1', 0.017],
  ['E2', 0.017],
  ['E3', 0.017],
  ['E5', 0.016],
  ['E7', 0.016],
  ['S0', 0.15],
  ['Irr', 0.05],
];
