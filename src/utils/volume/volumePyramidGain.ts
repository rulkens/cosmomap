import type { VolumePyramidSidecar } from '../../@types/data/volume/VolumePyramidSidecar';

/** Stretches a base level's codes so its own block-mean peak reads as 1, on the `log1p` curve. */
export function volumePyramidGain(
  sidecar: Pick<VolumePyramidSidecar, 'levelMax' | 'codeTop'>,
  baseLevel: 1 | 2,
): number {
  return Math.log1p(sidecar.codeTop) / Math.log1p(sidecar.levelMax[baseLevel]);
}
