export const DUST_PATCHES_MANIFEST_URL = '/lut/dustPatches/library.json';
export const DUST_PATCHES_LIBRARY_URL = '/lut/dustPatches/library.bin';

export const DUST_PATCHES_CELL_KPC = 0.1;
/** The widest disc drawn, 24 kpc, in cells. */
export const DUST_PATCHES_MAX_SIDE = 480;

/** BLOCK, OVERLAP, KEPT, DRAWN and REGION of dustPatches.wesl (parity test). */
export const DUST_PATCHES_BLOCK = 40;
export const DUST_PATCHES_OVERLAP = 14;
export const DUST_PATCHES_DRAWN = 1500;
export const DUST_PATCHES_KEPT = 100;
export const DUST_PATCHES_REGION = 12100;

/** Parameter slots a job may use (one per wave), and their dynamic-offset stride. */
export const DUST_PATCHES_SLOTS = 256;
export const DUST_PATCHES_SLOT_STRIDE = 256;
/** Blocks searched per submit, so a frame fits between two. */
export const DUST_PATCHES_SUBMIT_BLOCKS = 16;

/** Flow direction is not bent tighter than a 2.5 kpc radius, per cell. */
export const DUST_PATCHES_SHARPEST = 1 / 25;

// The flow (flow.wesl): offsets are counted in FLOW_BINS steps, then blurred by so many cells.
export const DUST_PATCHES_FLOW_BINS = 2016;
export const DUST_PATCHES_FLOW_SIGMA = 3;

// The amounts and light (amounts.wesl, light.wesl), blur sigmas in finished cells.
export const DUST_PATCHES_ENVELOPE_SIGMA = 8.5;
/** The painted lanes as narrow as this are kept on the envelope. */
export const DUST_PATCHES_LANE_SIGMA = 1.5;
/** Cells the painted picture is blurred by under the sources' detail; see light.wesl. */
export const DUST_PATCHES_LIGHT_SIGMA = 4;
/** ringSums.wesl's RING_SUM_BINS, tables.wesl's end, and amounts.wesl's RINGS x RING_WORDS. */
export const DUST_PATCHES_RING_SUM_BINS = 96;
export const DUST_PATCHES_TABLES = 194;
export const DUST_PATCHES_HISTOGRAM_WORDS = 10 * 2050;

/** How far a knot is moved to the brightest young light near it. */
export const DUST_PATCHES_KNOT_REACH_KPC = 0.5;
/** A draft is painted on cells this many finished ones wide, for a quarter of the arithmetic. */
export const DUST_PATCHES_DRAFT_COARSE = 2;
/** An edited galaxy is quilted once no newer edit has come this long after its draft. */
export const DUST_PATCHES_SETTLE_MS = 250;
