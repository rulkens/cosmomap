import type { VolumePyramidFormatRow } from './VolumePyramidFormatRow';

/** The formats a volume may load as, per channel kind, each list in preference order. */
export type VolumePyramidFormats = {
  readonly r: readonly VolumePyramidFormatRow<'astc6' | 'bc4' | 'r8'>[];
  readonly rgba: readonly VolumePyramidFormatRow<'astc6' | 'bc7' | 'rgba8'>[];
};
