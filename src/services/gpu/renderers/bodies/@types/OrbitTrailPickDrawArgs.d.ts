import type { OrbitTrailView } from '../../../../../@types/rendering/orbitTrailRenderer/OrbitTrailView';
import type { VisibleOrbitTrail } from '../../../../../@types/rendering/orbitTrailRenderer/VisibleOrbitTrail';

/** The trails to stamp, the view's values, and the hit area in canvas px (the view's viewport may be 1x1). */
export type OrbitTrailPickDrawArgs = {
  readonly trails: readonly VisibleOrbitTrail[];
  readonly at: OrbitTrailView;
  readonly halfWidthPx: number;
  /** The farthest a ribbon sample's neighbour can reach. */
  readonly maxReachPx: number;
};
