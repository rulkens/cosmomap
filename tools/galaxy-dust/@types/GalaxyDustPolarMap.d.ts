/** A log-polar dust column map: row = ring (inner first), column = azimuth from +x towards +y. */
export type GalaxyDustPolarMap = {
  readonly az: number;
  readonly rings: number;
  readonly rMin: number;
  readonly column: Float32Array;
};
