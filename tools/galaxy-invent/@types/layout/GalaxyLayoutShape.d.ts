/** One Gaussian of a density map's coarse shape. */
export type GalaxyLayoutShape = readonly [
  x: number,
  z: number,
  major: number,
  minor: number,
  angle: number,
  weight: number,
];
