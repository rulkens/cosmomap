/**
 * The tracer works on a log-polar grid of the deprojected disc, where a logarithmic spiral
 * is a straight line whose tilt is its pitch. Values were fitted on marked arms.
 */

import type { TraceThresholds } from '../../../@types/matcher/TraceThresholds';

export const TRACE_COLUMNS = 512;
export const TRACE_ROWS = 216;
/** Reflected rows above and below; makes the transform height 256. */
export const TRACE_PAD_ROWS = 20;
/** Radians per column, and ln(radius) per row. */
export const TRACE_STEP = (2 * Math.PI) / TRACE_COLUMNS;

/** Columns per path segment; a slope is rows per segment. */
export const TRACE_STRIDE = 8;
export const TRACE_SEGMENTS = TRACE_COLUMNS / TRACE_STRIDE;
export const TRACE_TURNS = 3;
/** Columns between the nodes of a curve. */
export const TRACE_NODE_COLUMNS = 4;
/** Pitches of -27 to 65 degrees: real arms run circular, and bend back, for whole stretches. */
export const TRACE_SLOPES: readonly number[] = [
  -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 17,
];
/** The flattest slope that counts toward the winding sense. */
export const TRACE_SENSE_MIN_SLOPE = 2;

/** Ridge widths across the curve (Gaussian sigma, grid cells), searched separately. */
export const TRACE_SCALE_SETS: readonly (readonly number[])[] = [
  [3, 4.5, 7],
  [7, 10, 14],
];
export const TRACE_ELONGATION = 3;
export const TRACE_MIN_ALONG_SIGMA = 10;

/** Blur (grid cells) of the local background each cell is compared with. */
export const TRACE_BACKGROUND_SIGMA = 40;

/** Response (in row noise units) a path must exceed to gain score. */
export const TRACE_BASELINE = 2;
export const TRACE_SLOPE_CHANGE_COST = 0.5;
export const TRACE_PATHS = 24;
export const TRACE_MIN_PATH_SCORE = 2;
export const TRACE_TRIM_RESPONSE = 1.5;
export const TRACE_MASK_HALF_ROWS = 8;
export const TRACE_MASK_PITCH_RANGE = (30 * Math.PI) / 180;
/** About 0.117 of the disc radius: the bulge is not traced. */
export const TRACE_MIN_ROW = 40;

/** Curves closer than this (disc radii) are one; the weaker is cut away there. */
export const TRACE_DUPLICATE_DISTANCE = 0.055;

/**
 * A run of nodes is kept above `low` if somewhere it reaches `high` (node model probability) and it
 * is `minLength` disc radii long. Photos use the first only. Dust maps try them in order until one
 * keeps a curve: patchy dust rarely passes the first, and a weaker curve (its `significance` says
 * so) serves better than none.
 */
export const TRACE_THRESHOLDS: readonly TraceThresholds[] = [
  { high: 0.75, low: 0.55, minLength: 0.55 },
  { high: 0.75, low: 0.55, minLength: 0.3 },
  { high: 0.55, low: 0.4, minLength: 0.3 },
  { high: 0.3, low: 0.2, minLength: 0.2 },
];

/** A curve starting this close to another's end, heading within this angle, continues it. */
export const TRACE_JOIN_DISTANCE = 0.09;
export const TRACE_JOIN_TURN = (35 * Math.PI) / 180;

/** A curve starting this close to a stronger one, and no longer than this, is its spur. */
export const TRACE_SPUR_JOIN = 0.08;
export const TRACE_SPUR_MAX_LENGTH = 0.4;

/** A pinhole in the coverage closes if this share of the pixels within this many radii is seen. */
export const TRACE_HOLE_REACH = 0.025;
export const TRACE_HOLE_COVER = 0.15;

/** Grid cells kept clear around unobserved sky. */
export const TRACE_COVERAGE_MARGIN = 6;
