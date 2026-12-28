import type { HeroMediaPlan } from './@types/HeroMediaPlan';

/**
 * The film is the whole of the `heroFlight` take: the pull-back ends at 40 s and
 * rests to 41.5 s, and the recorder's one frame after that shows every label.
 * The arrival (Flight/Arrive.module.css) draws on the universe sphere at
 * measured places: a new cut point or recording means measuring again.
 *
 * Encode, measured on this footage (dense star and galaxy dots, far costlier
 * than the August take), 24 fps and a one second GOP; SSIM Y against the take at
 * 1600x900, the size a desktop shows:
 *   1280x720 CRF 33    12.6 MB  0.716   CRF 36  5.8 MB  0.638   CRF 27  41 MB
 *   1600x900 CRF 35.5  12.5 MB  0.727   CRF 38  6.6 MB  0.655   CRF 30  41 MB
 * 1600 wide keeps the web's filaments sharper for the same bytes.
 */
export const HERO_MEDIA: HeroMediaPlan = {
  videoFile: 'earth-to-universe-v3.mp4',
  inSec: 0,
  outSec: 41.5,
  width: 1600,
  fps: 24,
  crf: 35.5,
  holdFrames: 6,
};
