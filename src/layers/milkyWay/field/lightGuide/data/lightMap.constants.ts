/**
 * Texels across the light map unless the look states others (`quality.lightMapSize`, a power of
 * two): finer than the guide's polar cells outside the central eighth.
 */
export const LIGHT_MAP_SIZE = 512;

/** Half-width of the map in guide radii: the disc's light falls away past the guide's edge. */
export const LIGHT_MAP_REACH = 1.3;

/** How far out a guide's cells are measured light; a map that states its edge says its own. */
export const LIGHT_MAP_MEASURED_TO = 0.92;
/** Radii over which the measured light hands over to the fitted fall. */
export const LIGHT_MAP_HANDOVER_WIDTH = 0.22;
/** The same for a map whose edge fades: only its very end is eased out. */
export const LIGHT_MAP_END_WIDTH = 0.1;

/**
 * The e-folding of light past a disc's break, in guide radii: the Milky Way's 1.2 kpc past 13 kpc
 * (Sale et al. 2010, MNRAS 402, 713), with room, on a 20 kpc disc.
 */
export const DISC_END_SCALE = 0.1;
/** The Gaussian e-folding that closes the disc off before the map ends (see `DiscEnd`). */
export const DISC_END_FALL = 0.12;
/** Dust's scale length over the stars' (Casasola et al. 2017, A&A 605, A18). */
export const DUST_SCALE_RATIO = 1.8;
