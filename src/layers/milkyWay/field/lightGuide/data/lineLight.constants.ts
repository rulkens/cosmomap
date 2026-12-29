/**
 * The HII regions of the ionised gas's line light: how many, how bright, how large.
 * Measured offline on galaxy images.
 */

/** HII regions drawn one by one; they take their places out of the young clusters'. */
export const HII_KNOTS = 150;
/** Share of a predicted disc's line light in those regions; the rest glows as diffuse gas. */
export const PREDICTED_KNOT_SHARE = 0.22;
/**
 * dN/dL ~ L^-slope between these, log10 erg/s: the brightest tenth of 150 then holds about 0.4
 * of their light, as in the measured galaxies.
 */
export const HII_LF_SLOPE = 2;
export const HII_LOG_L = [37.4, 39.6] as const;
/** log10 r/pc = [0] + [1] (log10 L - 38). */
export const HII_SIZE_LAW = [1.85, 0.22] as const;
