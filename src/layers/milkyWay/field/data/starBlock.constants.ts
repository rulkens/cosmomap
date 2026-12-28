// The block of unresolved stars (`starBlockTexels`): `starBlock.wesl` reads it
// by the same numbers.

/** Texels a side of the block, which repeats. */
export const STAR_BLOCK_SIDE = 128;
/** Ray slopes a side of the table, plan distance per unit height, `STAR_BLOCK_STEP` apart. */
export const STAR_BLOCK_SLOPES = 16;
export const STAR_BLOCK_STEP = 0.25;
/** Its thickness in texels, the heights its stars are binned to. */
export const STAR_BLOCK_DEPTH = 16;
/** The stored value is the unit fluctuation over this. */
export const STAR_BLOCK_RANGE = 5;
