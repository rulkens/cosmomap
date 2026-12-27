/** The distance fade's sliders, and what a link may set them to. */
export const FADE_RANGES = {
  fadeApproachFullAt: { min: 0, max: 20 },
  fadeApproachGoneAt: { min: 0, max: 5 },
  fadeFullPx: { min: 0, max: 64 },
  fadeGonePx: { min: 0, max: 64 },
} as const;
