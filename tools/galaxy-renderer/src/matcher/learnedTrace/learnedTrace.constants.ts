// The input grid the network was trained on; tools/arm-tracer-training/grid.py must agree.
export const ARM_NET_COLUMNS = 384;
export const ARM_NET_ROWS = 192;
export const ARM_NET_MIN_RADIUS = 0.04;
export const ARM_NET_STEP_LN = -Math.log(ARM_NET_MIN_RADIUS) / ARM_NET_ROWS;
export const ARM_NET_STEP_AZIMUTH = (2 * Math.PI) / ARM_NET_COLUMNS;
/** Larger images are area-averaged down to this disc radius before sampling. */
export const ARM_NET_WORK_RADIUS = 600;

// Linking, lengths in output cells (twice the input steps).
export const ARM_SEED = 0.45;
export const ARM_LOW = 0.3;
export const ARM_MAX_GAP = 4;
export const ARM_MAX_GAP_UNCOVERED = 8;
export const ARM_MIN_LENGTH = 24;
export const SPUR_MIN_LENGTH = 8;
export const ARM_MIN_MEAN = 0.48;
export const SPUR_MIN_MEAN = 0.5;
export const ARM_JOIN_REACH = 26;
export const ARM_JOIN_COSINE = 0.9;
/** A curve end survives where its smoothed contrast beats this many median contrasts. */
export const ARM_TRIM_CONTRAST = 1.4;
/** A curve that laps itself this flat is a ring, not an arm (M83, M31); NGC 1300's arm reaches 356 degrees. */
export const ARM_RING_TURN = 2.2 * Math.PI;
export const ARM_RING_PITCH = (5 * Math.PI) / 180;
/** Annotated crest width over the learned envelope width, fitted on the 15 tuning galaxies. */
export const ARM_WIDTH_SCALE = 0.65;
