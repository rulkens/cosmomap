import type { DustBandScore } from '../../../@types/matcher/DustBandScore';
import type { DustDescriptor } from '../../../@types/matcher/DustDescriptor';
import type { DustScore } from '../../../@types/matcher/DustScore';
import type { DustScoreMode } from '../../../@types/matcher/DustScoreMode';
import type { DustScorePart } from '../../../@types/matcher/DustScorePart';
import { DUST_BAND_SIGMAS, DUST_WORK_RADIUS } from './dustScore.constants';
import { DUST_LOSS_POWER, DUST_PART_FLOORS } from './dustScore.constants';
import { dustPartDistances } from './dustPartDistances';
import { wedgeJackknife } from './measure/wedgeJackknife';

/** Loss and parts (all in floors) of `candidate` against `reference`; the reference decides usable bands. */
export function compareDustDescriptors(
  reference: DustDescriptor,
  candidate: DustDescriptor,
  mode: DustScoreMode,
): DustScore {
  if (reference.workRadius !== candidate.workRadius) {
    throw new Error('dust descriptors measured at different work radii');
  }
  const common = reference.mask.map((v, i) => v & candidate.mask[i]!);
  const bands: DustBandScore[] = reference.contrast.map((c, k) => {
    const ratio = candidate.contrast[k]! / c;
    const ratioError =
      ratio *
      Math.hypot(
        reference.contrastError[k]! / c,
        candidate.contrastError[k]! / Math.max(candidate.contrast[k]!, 1e-6),
      );
    let correlation: number | null = null;
    let correlationError: number | null = null;
    if (mode === 'aligned') {
      // Pixel noise in the reference caps the correlation a perfect map can reach.
      const attenuation = Math.sqrt(1 - Math.min(reference.noiseShare[k]!, 0.9));
      const result = wedgeJackknife(
        reference.bands[k]!,
        candidate.bands[k]!,
        common,
        (va, vb, cov) => cov / Math.max(Math.sqrt(va * vb), 1e-20),
      );
      correlation = Math.min(1, result.value / attenuation);
      correlationError = result.error / attenuation;
    }
    return {
      sigma: DUST_BAND_SIGMAS[k]! / DUST_WORK_RADIUS,
      usable: reference.usable[k]!,
      ratio,
      ratioError,
      correlation,
      correlationError,
    };
  });
  const distances = dustPartDistances(reference, candidate, bands);
  const parts: Partial<Record<DustScorePart, number>> = {};
  for (const [key, value] of Object.entries(distances) as [DustScorePart, number][]) {
    parts[key] = value / DUST_PART_FLOORS[key];
  }

  const entries = Object.entries(parts) as [DustScorePart, number][];
  const loss =
    (entries.reduce((sum, [, value]) => sum + value ** DUST_LOSS_POWER, 0) / entries.length) **
    (1 / DUST_LOSS_POWER);
  return { loss, parts, bands };
}
