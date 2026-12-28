/** A curve as points by arc length, in disc radii; `normal` is the unit one pointing outward. */
export type ArmPath = readonly {
  readonly arc: number;
  readonly x: number;
  readonly z: number;
  readonly forward: readonly [number, number];
  readonly normal: readonly [number, number];
  readonly width: number;
}[];
