/**
 * An S0's spheroid as round Gaussians, (sigma / disc radius, share of its light): a compact cusp
 * in a wide halo. Fitted to the 3.6 um major and minor axis profiles of M104 and NGC 5866
 * (Spitzer SINGS), both within 15% rms.
 */
export const LENTICULAR_SPHEROID_SHELLS = [
  [0.01, 0.03],
  [0.028, 0.09],
  [0.075, 0.16],
  [0.19, 0.31],
  [0.45, 0.22],
  [0.9, 0.19],
] as const;
