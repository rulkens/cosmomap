/** A kpc of an arm: its complex of young stars. Disc radii. */
export type ArmStretch = {
  readonly centre: readonly [number, number];
  readonly along: readonly [number, number]; // unit, the way the arm runs there
  readonly count: number; // HII regions
  readonly gain: number; // its young light over the arm's about it
  readonly random: () => number; // the stretch's own stream, for what is placed in it
};
