/** A shape, in the bar's own length, width and height; shares sum to 1. */
export type GalaxyBarBlob = {
  readonly offset: number;
  readonly along: number;
  readonly across: number;
  readonly polar: number;
  readonly share: number;
};
