import type { EndCard } from '../@types/EndCard';
import type { HeroMediaPlan } from '../@types/HeroMediaPlan';

/**
 * ffmpeg arguments for the scrub video. Scroll seeks it constantly, so the GOP
 * is one second with scene-cut keyframes off (a seek decodes at most one GOP);
 * `+faststart` lets playback begin before the file has finished arriving.
 * The recording is full-range and tagged BT.601; browsers disagree on
 * full-range H.264, so it is converted to limited-range BT.709 here. The take is
 * an sRGB canvas, and Chrome draws untagged footage brighter and bluer than the
 * stills: `setparams` sets the tags, since the encoder takes them from the
 * frames and drops ffmpeg's `-color_primaries`/`-color_trc`.
 * With an `endCard`, the last frame holds while that PNG fades in over it.
 */
export function scrubVideoArgs(
  plan: Omit<HeroMediaPlan, 'videoFile'>,
  input: string,
  output: string,
  endCard?: EndCard & { png: string },
): string[] {
  const height = Math.round((plan.width * 9) / 16 / 2) * 2;
  const scale =
    `scale=${plan.width}:${height}:flags=lanczos:in_range=pc:out_range=tv:` +
    'in_color_matrix=bt601:out_color_matrix=bt709';
  const tags = 'setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1';
  // One `tpad` pads both ends: a second one after a start pad drops frames (five, on ffmpeg 9.0).
  const cardHold = endCard
    ? `:stop_mode=clone:stop=${(endCard.fadeSec + endCard.holdSec) * plan.fps}`
    : '';
  const hold =
    `trim=start_frame=${plan.holdFrames},setpts=PTS-STARTPTS,` +
    `tpad=start=${plan.holdFrames}:start_mode=clone${cardHold}`;
  const flight = `fps=${plan.fps},${hold},${scale},${tags},format=yuv420p`;
  // The card is RGB, and swscale converts with BT.601 unless told otherwise.
  const filters = endCard
    ? [
        '-filter_complex',
        `[0:v]${flight}[flight];` +
          `[1:v]scale=${plan.width}:${height}:out_range=tv:out_color_matrix=bt709,format=yuva420p,` +
          `fade=t=in:st=${plan.outSec}:d=${endCard.fadeSec}:alpha=1[card];` +
          `[flight][card]overlay=shortest=1,${tags},format=yuv420p`,
      ]
    : ['-vf', flight];
  return [
    '-y',
    '-t',
    String(plan.outSec),
    '-i',
    input,
    ...(endCard ? ['-loop', '1', '-framerate', String(plan.fps), '-i', endCard.png] : []),
    '-an',
    ...filters,
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    String(plan.crf),
    '-profile:v',
    'high',
    '-g',
    String(plan.fps),
    '-keyint_min',
    String(plan.fps),
    '-sc_threshold',
    '0',
    '-movflags',
    '+faststart',
    output,
  ];
}
