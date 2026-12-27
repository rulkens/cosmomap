/**
 * Exposures of a `transmit` view, rising: each light is read from the highest that leaves it under
 * white. A view still white at the lowest is captured lower, see `captureExposureStack`.
 */
export const TRANSMIT_EXPOSURES = [0.001, 0.005, 0.02, 0.1, 0.5, 3] as const;
