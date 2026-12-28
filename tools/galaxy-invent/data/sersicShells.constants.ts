/** Sigmas of the Gaussians below, per half-light radius. */
export const SERSIC_SHELL_SIGMAS = [0.02, 0.05, 0.12, 0.28, 0.6, 1.3, 2.8] as const;

/**
 * Sersic profiles of index 1 to 6 as round Gaussians: each one's share of the light, by the
 * sigmas above. Non-negative least squares on the projected profile from 0.05 to 6 half-light
 * radii, within 4% rms (8% at index 1).
 */
export const SERSIC_SHELL_SHARES = [
  [0, 0, 0.008, 0.04, 0.448, 0.491, 0.012],
  [0.001, 0.006, 0.037, 0.131, 0.299, 0.368, 0.157],
  [0.006, 0.017, 0.066, 0.15, 0.261, 0.274, 0.226],
  [0.014, 0.03, 0.085, 0.155, 0.239, 0.225, 0.251],
  [0.023, 0.041, 0.099, 0.155, 0.224, 0.196, 0.261],
  [0.033, 0.051, 0.108, 0.154, 0.212, 0.177, 0.264],
] as const;
