/**
 * SplatFramePlan — which field targets one frame encodes and composites, as
 * one value computed once per frame by `planSplatFrame`. The renderer encodes
 * exactly `encodes` and the composite loop adds exactly `composites`, so a
 * target the frame never cleared can't be summed into HDR.
 */
import type { SplatTargetId } from './SplatTargetId';

export type SplatFramePlan = {
  /** Encode order, a subsequence of `FIELD_TARGET_IDS`. */
  readonly encodes: readonly SplatTargetId[];
  /** `encodes` minus `'dustMap'`, in the same order; never re-derived. */
  readonly composites: readonly SplatTargetId[];
  /** The young tier's disc fade at the frame's anchor eye; every view's header uses it, so none disagrees with the gate on `'young'`. */
  readonly youngDiscFade: number;
};
