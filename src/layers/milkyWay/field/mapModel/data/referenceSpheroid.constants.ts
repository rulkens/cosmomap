import { REFERENCE_BULGE_SIZE } from '../../../../../services/engine/galaxyGenerator/shared/data/referenceBulgeSize.constants';

/**
 * The bulge that the disc's flare, its central lift and the height cap of the bar's lobes are
 * stated against. A constant, so a bulge edit moves the bulge alone. `radius` is in outer radii;
 * `flattening` and `falloff` are a disc galaxy's.
 */
export const REFERENCE_SPHEROID = {
  radius: 0.34 * REFERENCE_BULGE_SIZE,
  flattening: 0.62,
  falloff: 0.5,
} as const;
