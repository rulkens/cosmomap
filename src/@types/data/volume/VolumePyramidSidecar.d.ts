import type { VolumeCodeCurve } from './VolumeCodeCurve';
import type { VolumePyramidGeometry } from './VolumePyramidGeometry';

/** The pyramid's JSON file (one per field, beside its level files). */
export type VolumePyramidSidecar = VolumePyramidGeometry & {
  /** Raw peak of each whole block-mean level; index = level, 0 = native. */
  readonly levelMax: readonly [number, number, number, number];
  /** How every level's codes decode against `codeTop`. */
  readonly codeCurve: VolumeCodeCurve;
  /** The raw value code 255 decodes to, every level alike; anything above it coded 255. */
  readonly codeTop: number;
};
