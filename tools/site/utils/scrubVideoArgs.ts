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
 */
export function scrubVideoArgs(
  plan: Pick<HeroMediaPlan, 'inSec' | 'outSec' | 'width' | 'fps' | 'crf' | 'holdFrames'>,
  input: string,
  output: string,
): string[] {
  const height = Math.round((plan.width * 9) / 16 / 2) * 2;
  const scale =
    `scale=${plan.width}:${height}:flags=lanczos:in_range=pc:out_range=tv:` +
    'in_color_matrix=bt601:out_color_matrix=bt709';
  const tags = 'setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1';
  const hold = plan.holdFrames
    ? `trim=start_frame=${plan.holdFrames},setpts=PTS-STARTPTS,` +
      `tpad=start=${plan.holdFrames}:start_mode=clone,`
    : '';
  return [
    '-y',
    '-ss',
    String(plan.inSec),
    '-t',
    String(plan.outSec - plan.inSec),
    '-i',
    input,
    '-an',
    '-vf',
    `fps=${plan.fps},${hold}${scale},${tags},format=yuv420p`,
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
