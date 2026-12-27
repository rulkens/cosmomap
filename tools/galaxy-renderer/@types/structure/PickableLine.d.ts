import type { StructurePick } from '../../../../src/@types/galaxy/edit/StructurePick';

/** A line on screen a click can land on, and what it picks. */
export type PickableLine = {
  readonly pick: StructurePick;
  /** Null where the point is behind the camera. */
  readonly points: readonly (readonly [number, number] | null)[];
};
