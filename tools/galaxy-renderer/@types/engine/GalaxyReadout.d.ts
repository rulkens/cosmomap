/** What the engine is drawing now, for the header pills. */
export type GalaxyReadout = {
  /** Light components of the drawn field. */
  readonly light: number;
  /** Dust components drawn; null while a dust map is drawn instead. */
  readonly dust: number | null;
  /** A model, noise bake or dust map is still being built. */
  readonly pending: boolean;
};
