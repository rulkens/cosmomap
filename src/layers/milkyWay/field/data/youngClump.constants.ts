// The young light's clumping field (`youngClumpField`); `youngClump.wesl` reads
// it by the same numbers. Its slopes are the star block's.

/** Texels a side of the plan, which repeats, and of the height, pc each. */
export const YOUNG_CLUMP_SIDE = 128;
export const YOUNG_CLUMP_DEPTH = 32;
export const YOUNG_CLUMP_TEXEL_PC = 6;
/** Levels of the column table: each halves the plan and the columns of slopes. */
export const YOUNG_CLUMP_MIPS = 5;
/** A stored texel is the fourth root of the factor over these: in the field, and in a column of it. */
export const YOUNG_CLUMP_FIELD_RANGE = 512;
export const YOUNG_CLUMP_COLUMN_RANGE = 512;
