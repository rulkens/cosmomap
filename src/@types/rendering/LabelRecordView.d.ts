import type { OutputProjection } from './OutputProjection';
import type { Vec2 } from '../../../packages/shared/src/@types/math/Vec2';

/** What the record draw reads per frame besides the records: the projection, the two pick words
 *  whose labels it whitens, and the selected subject's ring, which its leader meets. */
export type LabelRecordView = {
  readonly projection: OutputProjection;
  readonly hoveredPick: number | null;
  readonly selectedPick: number | null;
  readonly selectedRingCentrePx: Readonly<Vec2>;
  /** Outer radius of the ring's ink in output px; 0 = no ring. */
  readonly selectedRingPx: number;
  readonly selectedStrokePx: number;
};
