/**
 * The ionised gas's line light: H-alpha, H-beta, [OIII], [NII], [SII].
 * Measured by tools/galaxy-dust (hiiStatistics.py, hiiLineColours.py).
 */

/** Share of a star-forming disc's light in lines at colour strength 1; `lineDial` scales it up. */
export const LINE_SHARE = 0.015;
/** A disc with less of its light in young stars than this gets proportionally less line light. */
export const FULL_LINE_YOUNG_SHARE = 0.05;
/** Linear rgb of low-excitation line light as the eye sees it, from the median line ratios. */
export const LINE_COLOR = [2.53, 0.55, 0.96] as const;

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
/**
 * Predicted regions come in complexes: each starts one with this chance, else joins one, the
 * larger the likelier, within these sigmas along and across the arm, pc. Set so that a region has
 * about the measured galaxies' excess of neighbours within 300 pc and 1 kpc over an even spread.
 */
export const NEW_COMPLEX_CHANCE = 0.7;
export const COMPLEX_SIGMA_PC = [500, 170] as const;

/** Line light per cell without a narrow-band map: young^[0] * dust column^[1]. */
export const PREDICTED_LINE_POWERS = [0.69, 0.29] as const;
