/** What no measurement and no draw states, for one Hubble group. Lengths in the outer radius. */
export type TypicalGalaxyValues = {
  /** Light per disc area, as a share of the Milky Way's. */
  readonly lightPerArea: number;
  /** Shares of the galaxy's light; the disc has the rest. `bar` only where the type is barred. */
  readonly bulge: number;
  readonly bar: number;
  readonly halo: number;
  readonly youngShare: number;
  readonly gr: number;
  readonly bulgeGr: number;
  readonly bulgeFlattening: number;
  /** Where the group has no measured `bulge.radius`: an elliptical's or lenticular's spheroid. */
  readonly bulgeRadius?: number;
  readonly meanAv: number;
  /** Dust sigma over the stars'. */
  readonly dustHeight: number;
  /** A disc that is warped at all. */
  readonly warped: boolean;
};
