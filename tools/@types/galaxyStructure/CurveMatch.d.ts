/** One automatic curve paired with the corrected curve it found. Errors are in disc radii. */
export type CurveMatch = {
  readonly auto: number;
  readonly truth: number;
  readonly crestError: number;
  /** Distance between the inner ends. */
  readonly startError: number;
  readonly endError: number;
  readonly widthError: number;
};
