/** Where a place lies across the nearest of some curves, and how strong that curve is there. */
export type ArmField = {
  /** In the curve's widths, + outward, `REDRAW_ARM_REACH` where none is near. */
  readonly offset: (x: number, z: number) => number;
  readonly strength: (x: number, z: number) => number;
  /** That curve's index, and how far along it the place lies; 0 where none is near. */
  readonly curve: (x: number, z: number) => number;
  readonly arc: (x: number, z: number) => number;
};
