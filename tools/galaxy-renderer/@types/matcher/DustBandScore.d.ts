export type DustBandScore = {
  /** Band sigma as a fraction of the disc radius. */
  readonly sigma: number;
  /** False where the reference's noise or baked blur leaves nothing to match. */
  readonly usable: boolean;
  /** Candidate over reference contrast, 1 = matched. */
  readonly ratio: number;
  readonly ratioError: number;
  /** Noise-corrected Pearson correlation; null in character mode. */
  readonly correlation: number | null;
  readonly correlationError: number | null;
};
