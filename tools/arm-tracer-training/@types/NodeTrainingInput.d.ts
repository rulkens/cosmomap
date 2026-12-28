import type { DustScoreImage } from '../../galaxy-renderer/@types/matcher/DustScoreImage';
import type { GalaxyStructureTraceOptions } from '../../galaxy-renderer/@types/matcher/GalaxyStructureTraceOptions';

/** A training image as traceGalaxyStructure would take it. */
export type NodeTrainingInput = {
  readonly image: DustScoreImage;
  readonly options: GalaxyStructureTraceOptions;
};
