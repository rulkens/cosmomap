export type BakeState = {
  readonly running: boolean;
  /** `Date.now()` when the running or last bake started. */
  readonly startedAt: number;
  /** The bake's latest output line. */
  readonly line: string;
  readonly error: string | null;
};
