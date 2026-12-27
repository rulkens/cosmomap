/** Null where there is nothing to divide by: no clear arm, no traced arm, no spur. */
export type TraceScore = {
  readonly armFound: number | null;
  readonly armFalse: number | null;
  readonly crestMedian: number | null;
  readonly crestP90: number | null;
  readonly widthErrorMedian: number | null;
  readonly widthBias: number | null;
  readonly widthCorrelation: number | null;
  readonly spurRecall: number | null;
  readonly spurPrecision: number | null;
};
