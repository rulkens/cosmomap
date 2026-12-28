import type { DebugViewWeights } from './DebugViewWeights';
import type { IsmMapChannelWeights } from './IsmMapChannelWeights';
import type { IsmMapSeedingLanes } from './IsmMapSeedingLanes';

/** The render knobs the header and frame-lane builders read. */
export type FieldHeaderRenderLanes = {
  readonly hiiNearFadeStart: number;
  readonly hiiNearFadeEnd: number;
  readonly starGrainWarpAmp: number;
  readonly starGrainFeatureScaleNear: number;
  readonly starGrainFeatureScaleFar: number;
  readonly cutFloor: number;
  readonly debugViews: DebugViewWeights;
  readonly galaxyWeight: number;
  readonly ismMapChannels: IsmMapChannelWeights;
  /** The tool's seeding view; the app spreads `FIELD_CALIBRATION.render`'s zeros. */
  readonly ismMapSeeding: IsmMapSeedingLanes;
};
