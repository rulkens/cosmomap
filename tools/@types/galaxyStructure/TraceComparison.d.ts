import type { CurveMatch } from './CurveMatch';

/** How an automatic trace fares against a corrected one. Medians are null without a match. */
export type TraceComparison = {
  readonly matches: readonly CurveMatch[];
  /** Indices of corrected curves no automatic curve found. */
  readonly missed: readonly number[];
  /** Indices of automatic curves that match nothing. */
  readonly extra: readonly number[];
  readonly medianCrestError: number | null;
  /** Over every sample of every match, both ways: a local mistake the median hides. */
  readonly p90CrestError: number | null;
  readonly maxCrestError: number | null;
  readonly medianStartError: number | null;
  readonly medianEndError: number | null;
  readonly medianWidthError: number | null;
};
