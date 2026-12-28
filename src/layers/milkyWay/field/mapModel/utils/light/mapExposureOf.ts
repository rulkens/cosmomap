import type { Vec3 } from '../../../../../../../packages/shared/src/@types/math/Vec3';
import type { MapBrightnessPart } from '../../@types/MapBrightnessPart';
import { erf } from '../../../../../../utils/math/erf';
import { BRIGHTNESS_TARGET } from '../../data/brightnessTarget.constants';

/**
 * The exposure of a Map galaxy from `eye` looking along `fwd` (galaxy frame): 1 face-on, less as
 * the tilt piles its light into less of the screen. Parts behind the eye do not count, each
 * fading out as the eye passes through it.
 */
export function mapExposureOf(parts: readonly MapBrightnessPart[], eye: Vec3, fwd: Vec3): number {
  const sine = Math.abs(fwd[1]);
  const along = -(eye[0] * fwd[0] + eye[1] * fwd[1] + eye[2] * fwd[2]);
  const seen = brightnessOf(parts, sine, (p) => {
    const depth = Math.hypot(p.radial * Math.sqrt(1 - sine * sine), p.polar * sine);
    return 0.5 * (1 + erf(along / (depth * Math.SQRT2)));
  });
  const faceOn = brightnessOf(parts, 1, () => 1);
  return seen > 0 ? Math.min(1, Math.max(BRIGHTNESS_TARGET, faceOn) / seen) : 1;
}

/**
 * The light-weighted mean surface brightness, the integral of I^2 over that of I, which for
 * concentric Gaussians is exact. Dust is Disney et al.'s sandwich (1989, MNRAS 239, 939) face-on;
 * edge-on the stars above the layer are not behind it at all.
 */
function brightnessOf(
  parts: readonly MapBrightnessPart[],
  sine: number,
  frontShare: (part: MapBrightnessPart) => number,
): number {
  const shown = parts.map((p) => {
    const depth = p.tau / Math.hypot(sine, p.floorSine);
    const inLayer = depth > 0 ? -Math.expm1(-depth) / depth : 1;
    const outside = 1 - (sine * -Math.expm1(-depth)) / 2;
    return {
      dimmed: p.light * ((1 - p.inDust) * outside + p.inDust * inLayer),
      front: frontShare(p),
      across: p.radial * p.radial,
      up: (p.radial * sine) ** 2 + p.polar * p.polar * (1 - sine * sine),
    };
  });
  let sum = 0;
  let light = 0;
  shown.forEach((a, i) => {
    light += parts[i]!.light;
    for (const b of shown) {
      sum +=
        (a.front * a.dimmed * b.dimmed) /
        (2 * Math.PI * Math.sqrt((a.across + b.across) * (a.up + b.up)));
    }
  });
  return light > 0 ? sum / light : 0;
}
