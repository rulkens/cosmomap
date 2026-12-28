/**
 * A de Vaucouleurs profile (Sersic n = 4) as Gaussians: (sigma / effective radius, share of the
 * light). Least-squares fit of the projected profile, within 6% from 0.1 to 6 effective radii.
 */
export const DE_VAUCOULEURS_SHELLS = [
  [0.05, 0.036],
  [0.12, 0.086],
  [0.28, 0.151],
  [0.6, 0.252],
  [1.3, 0.218],
  [2.8, 0.257],
] as const;
