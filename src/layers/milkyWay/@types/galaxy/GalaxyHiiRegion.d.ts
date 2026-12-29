/** A bright HII region: `x`, `z` in the disc plane, `share` of all the line light. */
export type GalaxyHiiRegion = {
  readonly x: number;
  readonly z: number;
  readonly share: number;
  readonly radiusPc: number;
};
