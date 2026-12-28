/**
 * An exponential profile (Sersic n = 1) as Gaussians: (sigma / effective radius, share of the
 * light). Least-squares fit of the projected profile, within 5% from 0.05 to 5 effective radii.
 */
export const EXPONENTIAL_SHELLS = [
  [0.177, 0.027],
  [0.509, 0.281],
  [0.99, 0.507],
  [1.624, 0.185],
] as const;
