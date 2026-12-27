import type { DustBandScore } from '../../../@types/matcher/DustBandScore';
import type { DustDescriptor } from '../../../@types/matcher/DustDescriptor';
import type { DustScorePart } from '../../../@types/matcher/DustScorePart';

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;
/** |ln ratio|, floored so a flat map costs a finite amount. */
const logRatio = (a: number, b: number) => Math.abs(Math.log(Math.max(b, a / 20) / a));

/** The unscaled distance of each part; `bands` carries the per-band ratios and correlations. */
export function dustPartDistances(
  reference: DustDescriptor,
  candidate: DustDescriptor,
  bands: readonly DustBandScore[],
): Partial<Record<DustScorePart, number>> {
  const scored = bands.filter((band) => band.usable);
  const rings = reference.radial.flatMap((v, i) => {
    const other = candidate.radial[i]!;
    return v >= 0 && other >= 0 ? [Math.abs(v - other)] : [];
  });
  const distances: Partial<Record<DustScorePart, number>> = {
    pdf: mean(Array.from(reference.quantiles, (q, i) => Math.abs(q - candidate.quantiles[i]!))),
    coherence: Math.abs(reference.coherence - candidate.coherence),
    radial: mean(rings),
    arm: logRatio(reference.armContrast, candidate.armContrast),
  };
  if (scored.length > 0) {
    distances.contrast = mean(scored.map((band) => logRatio(1, band.ratio)));
    if (scored[0]!.correlation !== null) {
      distances.correlation = mean(scored.map((band) => 1 - band.correlation!));
    }
  }
  return distances;
}
