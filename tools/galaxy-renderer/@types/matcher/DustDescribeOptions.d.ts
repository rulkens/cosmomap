export type DustDescribeOptions = {
  /** Which of the 12 azimuthal wedges to measure (default all). Splits one reference into halves. */
  readonly wedges?: readonly boolean[];
  /** Finest band the filament statistics may see; pass the reference's `minBand` for a candidate. */
  readonly minBand?: number;
  /** Disc radius of the work grid in pixels (default 450). Smaller is faster and coarser. */
  readonly workRadius?: number;
};
