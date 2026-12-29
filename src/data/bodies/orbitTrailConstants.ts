/**
 * Orbit-trail constants the CPU side needs, TS twins of WESL values:
 * SEGMENTS in `orbitTrail/constants.wesl`, MAX_OCCLUDERS in `lib/trailOcclusion.wesl`.
 * `?static` WESL linking injects no values, so each pair is hand-mirrored and
 * pinned by `tests/services/gpu/shaders/orbitTrailConstants.parity.test.ts`.
 * SEGMENTS sizes the ribbon draw call (6 vertices per E-step); MAX_OCCLUDERS
 * sizes the per-frame occluder-sphere uniform the fragment loops over.
 */

export const RIBBON_SEGMENTS = 96; // MUST equal SEGMENTS in orbitTrail/constants.wesl
export const MAX_ORBIT_OCCLUDERS = 16; // MUST equal MAX_OCCLUDERS in lib/trailOcclusion.wesl

// Apparent-size fade band, in on-screen orbit DIAMETER pixels (no WESL twin):
// below CULL_PX an orbit is sub-pixel aliasing rather than a legible path and
// is dropped, then ramps in over CULL_PX→FULL_PX so it does not pop.
export const CULL_PX = 10;
export const FULL_PX = 20;

/** A trail's hit half width, CSS px either side of the line. */
export const TRAIL_PICK_HALF_WIDTH_CSS_PX = 6;
/** A trail drawn below this alpha (group fade times apparent-size ramp) takes no clicks. */
export const TRAIL_PICK_MIN_FADE = 0.1;
/** The colour multiplier of the hovered and the selected body's trail. */
export const HIGHLIGHTED_TRAIL_GAIN = 2.5;
/** How long a trail's highlight takes to fade in; shorter than out, so a hover answers at once. */
export const TRAIL_HIGHLIGHT_FADE_IN_MS = 100;
/** How long a trail's highlight takes to fade out. */
export const TRAIL_HIGHLIGHT_FADE_OUT_MS = 200;
