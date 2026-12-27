/**
 * A young share held for a galaxy without light maps of its own
 * (`data/seeds/galaxy_young_shares.seed.json`): no file states it and nothing recomputes it.
 */
export type StatedYoungShare = {
  readonly id: string; // the galaxy document's
  readonly youngShare: number; // of the disc's light, 0..1
  readonly from: string;
};
