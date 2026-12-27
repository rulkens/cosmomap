import type { PlacedVolume } from '../../../../@types/rendering/PlacedVolume';

/** The dust pyramid as its slot commits it. Every level's codes, the region's too, are cube roots
 *  of v / codeTop, so one scale decodes any read to the density optical depth needs. */
export type DustVolume = PlacedVolume & {
  /** The sidecar's `codeTop`, ZGR23 per pc. */
  readonly codeTop: number;
};
