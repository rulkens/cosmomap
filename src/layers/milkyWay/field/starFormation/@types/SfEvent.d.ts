/**
 * SfEvent — one seeded star-formation event on a young arm, placed by
 * `buildSfEventCatalog`. `age01` 0 = newborn (future HII knot), 1 = oldest
 * visible relic (largest swept bubble) — the single placement truth for the
 * HII knots (design doc N3).
 */
export type SfEvent = {
  readonly armIndex: number;
  readonly logR: number;
  readonly acrossOffset: number;
  readonly age01: number;
  readonly strength: number;
};
