import type { DustScoreImage } from '../../galaxy-renderer/@types/matcher/DustScoreImage';
import type { GalaxyStructureTraceOptions } from '../../galaxy-renderer/@types/matcher/GalaxyStructureTraceOptions';
import type { NodeTrainingInput } from './NodeTrainingInput';
import type { NodeTruthPoint } from './NodeTruthPoint';

/** One marked (or armless) image the node model learns from. */
export type NodeTrainingImage = {
  readonly id: string;
  /** Every set counts the same in the fit, and every image the same within its set. */
  readonly set: string;
  /** Images of one group share a cross-validation fold. */
  readonly group: string;
  /** Fit weight of a node off the marked arms. */
  readonly negativeWeight: number;
  /** A node this near a marked point (disc radii) is on the arm. */
  readonly tolerance: (width: number) => number;
  readonly truth: readonly NodeTruthPoint[];
  readonly load: () => NodeTrainingInput | Promise<NodeTrainingInput>;
};
