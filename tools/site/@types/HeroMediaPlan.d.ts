/**
 * What `npm run site:media` encodes from the owner's recording. `videoFile` is
 * versioned: the production copy is served `immutable`, so new bytes need a new
 * name (bump the suffix, then the site's flight data follows from this plan).
 */
export type HeroMediaPlan = {
  videoFile: string;
  /** The take is cut from its start to here. */
  outSec: number;
  width: number;
  fps: number;
  crf: number;
  /** Opening frames of the film that show the frame after them: the app's labels are still fading out. */
  holdFrames: number;
};
