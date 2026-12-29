/** One item's fade: a ramp of its blend (0..1) and this frame's value. */
export type FadeRamp = {
  readonly from: number;
  /** 1 while the item is on, 0 once it is not. */
  readonly to: 0 | 1;
  readonly sinceMs: number;
  /** Equals `to` exactly once the ramp is over. */
  readonly blend: number;
};
