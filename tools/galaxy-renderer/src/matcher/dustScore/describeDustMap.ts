import type { DustDescribeOptions } from '../../../@types/matcher/DustDescribeOptions';
import type { DustDescriptor } from '../../../@types/matcher/DustDescriptor';
import type { DustScoreImage } from '../../../@types/matcher/DustScoreImage';
import { blurImage } from './filter/blurImage';
import {
  DUST_ANNULUS,
  DUST_BAND_COUNT,
  DUST_BAND_SIGMAS,
  DUST_MAX_NOISE_SHARE,
  DUST_RESOLUTION_DROP,
  DUST_WORK_RADIUS,
  DUST_WORK_SIZE,
} from './dustScore.constants';
import { estimatePixelNoise } from './measure/estimatePixelNoise';
import { filamentCoherence } from './measure/filamentCoherence';
import { noiseBandGain } from './measure/noiseBandGain';
import { resampleDustImage } from './filter/resampleDustImage';
import { ringStatistics } from './measure/ringStatistics';
import { wedgeJackknife } from './measure/wedgeJackknife';
import { wedgeOf } from './measure/wedgeOf';

const QUANTILES = 64;

/**
 * Measures one map. The column is divided by its own local mean first, so every
 * statistic is unchanged by the image's overall brightness.
 */
export function describeDustMap(
  image: DustScoreImage,
  options: DustDescribeOptions = {},
): DustDescriptor {
  const workRadius = options.workRadius ?? DUST_WORK_RADIUS;
  const k = workRadius / DUST_WORK_RADIUS;
  const n = 2 * Math.round((DUST_WORK_SIZE * k) / 2);
  const half = (n - 1) / 2;
  const sigmas = DUST_BAND_SIGMAS.map((sigma) => sigma * k);
  const resampled = resampleDustImage(image, n, workRadius);
  const { column } = resampled;

  const mask = new Uint8Array(column.length);
  const valid = new Float32Array(column.length);
  let annulusSum = 0;
  let annulusCount = 0;
  for (let i = 0; i < column.length; i++) {
    const x = (i % n) - half;
    const y = Math.floor(i / n) - half;
    const r = Math.hypot(x, y) / workRadius;
    if (r < 0.97 && resampled.valid[i]) valid[i] = 1;
    if (!valid[i] || r <= DUST_ANNULUS[0] || r >= DUST_ANNULUS[1]) continue;
    if (options.wedges && !options.wedges[wedgeOf(x, y)]) continue;
    mask[i] = 1;
    annulusSum += column[i]!;
    annulusCount++;
  }

  // Local mean over the disc only, floored so empty regions do not blow up.
  const inside = blurImage(
    column.map((v, i) => v * valid[i]!),
    n,
    n,
    50 * k,
  );
  const coverage = blurImage(valid, n, n, 50 * k);
  const floor = (0.15 * annulusSum) / annulusCount;
  const base = inside.map((v, i) => Math.max(v / Math.max(coverage[i]!, 1e-6), floor, 1e-20));
  const normalised = column.map((v, i) => (valid[i] ? v / base[i]! : 1));

  const levels = [
    normalised,
    ...sigmas.slice(0, DUST_BAND_COUNT + 1).map((s) => blurImage(normalised, n, n, s)),
  ];
  const bands = Array.from({ length: DUST_BAND_COUNT }, (_, k) =>
    levels[k]!.map((v, i) => v - levels[k + 1]![i]!),
  );

  let inverseSquare = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i]) inverseSquare += 1 / base[i]! ** 2;
  const noise = estimatePixelNoise(image);
  const gain = noiseBandGain(image.radius, workRadius, sigmas);
  const noiseVariance = gain.map((g) => (noise * g) ** 2 * (inverseSquare / annulusCount));

  const contrast: number[] = [];
  const contrastError: number[] = [];
  const noiseShare: number[] = [];
  bands.forEach((band, k) => {
    const result = wedgeJackknife(band, band, mask, (variance) =>
      Math.sqrt(Math.max(variance - noiseVariance[k]!, 1e-8)),
    );
    contrast.push(result.value);
    contrastError.push(result.error);
    const total = result.value ** 2 + noiseVariance[k]!;
    noiseShare.push(Math.min(1, noiseVariance[k]! / Math.max(total, 1e-12)));
  });

  const usable = noiseShare.map(
    (share, band) =>
      share < DUST_MAX_NOISE_SHARE && sigmas[band]! >= (image.blurSigma ?? 0) * workRadius,
  );
  // A steep fall towards the finest bands is the source's resolution limit, not structure.
  for (const band of [1, 0]) {
    if (contrast[band]! < DUST_RESOLUTION_DROP * contrast[band + 1]!) {
      usable.fill(false, 0, band + 1);
    }
  }
  const minBand = options.minBand ?? Math.max(0, usable.indexOf(true));
  const fineSigma = Math.max(k, sigmas[minBand]!);

  const smoothed = blurImage(normalised, n, n, fineSigma);
  const sorted = smoothed.filter((_, i) => mask[i]).sort();
  const quantiles = Float32Array.from(
    { length: QUANTILES },
    (_, q) => sorted[Math.floor(((q + 0.5) / QUANTILES) * sorted.length)]!,
  );

  const coarse = blurImage(normalised, n, n, 8 * k);
  const fine = blurImage(normalised, n, n, fineSigma).map((v, i) => v - coarse[i]!);
  const ridgeLevel = fine.filter((_, i) => mask[i]).sort()[Math.floor(0.8 * annulusCount)]!;
  const coherence = filamentCoherence(normalised, fine, ridgeLevel, mask, fineSigma, workRadius);

  // Normalised convolution, so unmeasured pixels do not read as empty.
  const armSum = blurImage(
    normalised.map((v, i) => v * base[i]! * valid[i]!),
    n,
    n,
    13 * k,
  );
  const armCover = blurImage(valid, n, n, 13 * k);
  const armScale = armSum.map((v, i) => v / Math.max(armCover[i]!, 1e-6));

  return {
    bands,
    mask,
    contrast,
    contrastError,
    noiseShare,
    usable,
    minBand,
    workRadius,
    quantiles,
    coherence,
    ...ringStatistics(column, armScale, mask, workRadius),
  };
}
