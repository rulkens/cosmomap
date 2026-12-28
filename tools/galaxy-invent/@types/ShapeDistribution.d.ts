/** How one shape value spreads over one group of galaxies, in its value name's real unit. */
export type ShapeDistribution = {
  /** Galaxies measured. */
  readonly n: number;
  /** Values at `SHAPE_PROBABILITIES`. */
  readonly q: readonly number[];
  /** For a count: the share at 1, 2, 3… */
  readonly shares?: readonly number[];
  /** Key into `SHAPE_SOURCES`. */
  readonly source: string;
};
