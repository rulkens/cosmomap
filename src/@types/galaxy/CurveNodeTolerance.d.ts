/** How far the smooth line through fewer points may lie from a node of the line it replaces. */
export type CurveNodeTolerance = {
  /** Disc radii, both. */
  readonly place: number;
  readonly width: number;
  readonly contrast: number;
};
