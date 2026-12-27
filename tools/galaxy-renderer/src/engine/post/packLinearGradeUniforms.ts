import type { RenderSettings } from '../../../@types/engine/RenderSettings';
import { planckianToLinearRgb } from '../../../../../src/utils/color/planckianToLinearRgb';
import { AS_RENDERED_WHITE_K } from '../../data/asRenderedWhiteK.constants';
import { GRADE_UNIFORM_FLOATS } from './packGradeUniforms';

/** Rec.709, as the shader's. */
const LUMA = [0.2126, 0.7152, 0.0722] as const;

/** Stops of green cut at tint 1, and added at -1. */
const TINT_STOPS = 0.5;

/**
 * The pre-tone grade's uniform, `grade/linearFragment.wesl`'s `vec4`: xyz the channel gain (white
 * balance and tint as one, scaled so that grey keeps its luminance), w the saturation.
 */
export function packLinearGradeUniforms(
  {
    whiteBalanceK,
    tint,
    saturation,
  }: Pick<RenderSettings, 'whiteBalanceK' | 'tint' | 'saturation'>,
  dst?: Float32Array,
): Float32Array {
  const out = dst ?? new Float32Array(GRADE_UNIFORM_FLOATS);
  const green = 2 ** (-TINT_STOPS * tint);
  const chosen = planckianToLinearRgb(whiteBalanceK);
  const gain = planckianToLinearRgb(AS_RENDERED_WHITE_K).map(
    (screen, i) => (screen / chosen[i]!) * (i === 1 ? green : 1),
  );
  const luma = gain.reduce((sum, g, i) => sum + g * LUMA[i]!, 0);
  out.set(gain.map((g) => g / luma));
  out[3] = saturation;
  return out;
}
