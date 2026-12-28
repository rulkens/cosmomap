/** One galaxy's raw counts, in disc radii, so that galaxies can be pooled before dividing. */
export type TraceTally = {
  /** Length of clear arm in the truth, and the part of it a traced arm runs along. */
  readonly clearLength: number;
  readonly foundLength: number;
  /** Traced arm length on a clear arm, and on nothing; what lies on an unsure stretch is left out. */
  readonly trueLength: number;
  readonly falseLength: number;
  /** One entry per traced sample on a clear arm. */
  readonly crestErrors: readonly number[];
  /** Traced width minus true width, at the same samples. */
  readonly widthErrors: readonly number[];
  /** Per clear arm: correlation of traced and true width along it, weighted by its length. */
  readonly widthCorrelations: readonly { readonly r: number; readonly length: number }[];
  readonly spurs: number;
  readonly spursFound: number;
  readonly tracedSpurs: number;
};
