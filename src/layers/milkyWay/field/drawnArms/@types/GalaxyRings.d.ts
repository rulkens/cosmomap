/**
 * How much light and dust a galaxy has at each radius, on rings even in ln r from `rMin` to the
 * edge: all a steep disc's picture can say of its maps. Colour is g-r about the galaxy's own.
 */
export type GalaxyRings = {
  readonly rMin: number;
  readonly dust: readonly number[];
  readonly young: readonly number[];
  readonly old: readonly number[];
  readonly colour: readonly number[];
};
