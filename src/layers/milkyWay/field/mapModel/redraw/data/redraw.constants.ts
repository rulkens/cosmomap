/** Arc between the samples of a curve that are compared and drawn about, in disc radii. */
export const REDRAW_STEP = 0.01;
/** Farthest two samples may lie, or differ in width or contrast, and still be the same curve. */
export const REDRAW_SAME = { place: 0.006, width: 0.003, contrast: 0.03 } as const;

/** Cells a side of the square grid the weights of a redraw are laid on, over -1..1. */
export const REDRAW_SIDE = 512;
/**
 * Where the seam may run from a changed curve, in disc radii: at least `core` past the curve's own
 * width (its dust lane lies inward of its light) and at most `play` past that.
 */
export const REDRAW_SEAM = { core: 0.015, play: 0.05 } as const;
/** Half the width the two pictures are mixed over at the seam, and offsets the seam is sought at. */
export const REDRAW_FEATHER = 0.018;
export const REDRAW_SEAM_OFFSETS = 12;

/** Widths from a curve past which it says nothing of a place, and the grid that is read on. */
export const REDRAW_ARM_REACH = 2.5;
export const REDRAW_FIELD_SIDE = 320;
/** Cells a side of the grid a block's turn is sought on. */
export const REDRAW_LOOK_SIDE = 192;
/** The most an arm's strength counts for, over the galaxy's usual arm's. */
export const REDRAW_MOST_STRENGTH = 1.7;
/** A galaxy's usual level: bins by radius, and across an arm. */
export const REDRAW_PROFILE = { radii: 32, offsets: 21 } as const;
/** Disc radii over which an arm drawn past the traced ones fades by e. */
export const REDRAW_OUTER_SCALE = 0.23;
/**
 * The arm of a galaxy with no traced one to measure: how far over the level between the arms it
 * stands (colour: the g-r it adds), where across it, and how wide, in widths.
 */
export const REDRAW_OWN_ARM = {
  dust: { over: 2, at: -0.5, spread: 0.6 },
  old: { over: 1, at: 0, spread: 0.9 },
  young: { over: 2.5, at: 0, spread: 0.6 },
  lineLight: { over: 2.5, at: 0, spread: 0.6 },
  colour: { over: -0.08, at: 0, spread: 0.6 },
} as const;
/** Cells a side of the grid the arms' level is laid on, and widths it holds in full before fading. */
export const REDRAW_EXCESS_SIDE = 192;
export const REDRAW_PROFILE_HELD = 1.2;
/** An arm's ends run out over this many widths, at most this share of its length. */
export const REDRAW_TAPER = { widths: 4, share: 0.35 } as const;
/** The share of a galaxy's detail left beyond its range at each end. */
export const REDRAW_DETAIL_TAIL = 0.005;
/** Disc radii: structure wider than this is the usual level's to give, finer is copied. */
export const REDRAW_PATCH_SIGMA = 0.06;

/** Half a copied block's side, in disc radii, and the samples and turns tried for one. */
export const REDRAW_BLOCK = 0.09;
export const REDRAW_SEARCH = { samples: 6, turns: 72 } as const;
/**
 * Widths from an arm's middle past which its copy stops, and the widths it fades over; `least`
 * the widths of arc a curve needs to be copied along at all.
 */
export const REDRAW_STRIP = { off: 2, over: 0.8, least: 3 } as const;
/** Widths of arc an arm's end fades over. */
export const REDRAW_END = 1.5;
