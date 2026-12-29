/** One orbit trail's highlight: a ramp of its blend (0..1) and this frame's value. */
export type TrailHighlight = {
  readonly from: number;
  /** 1 while the trail is highlighted, 0 once it is not. */
  readonly to: 0 | 1;
  readonly sinceMs: number;
  /** Equals `to` exactly once the ramp is over. */
  readonly blend: number;
};
