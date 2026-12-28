import type { SplatDustSlices } from '../../dust/@types/SplatDustSlices';

/** The lanes derived per frame by `deriveSplatFrameLanes`; the rest ride `SplatHeaderRenderLanes`. */
export type SplatHeaderFrameLanes = {
  readonly analyticExposure: number;
  /** `render.cutFloor` × the caller's fade, so a fading field keeps the cut it has at full strength. */
  readonly cutFloor: number;
  readonly dustSlices: SplatDustSlices;
  readonly starGrainFeatureScale: number;
  /** `youngDiscFade` at this view's eye; multiplies the young tier's exposure alone. */
  readonly youngDiscFade: number;
};
