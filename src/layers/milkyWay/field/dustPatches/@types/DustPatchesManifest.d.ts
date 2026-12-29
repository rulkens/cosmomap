import type { DustPatchesChannel } from './DustPatchesChannel';

/** `public/lut/dustPatches/library.json`: the measured galaxies the patches are cut from. */
export type DustPatchesManifest = {
  /** What a channel's byte spans: `min` (0) to `max`, evenly or in ln(1 + value). */
  channels: Record<DustPatchesChannel, { min?: number; max: number; log?: boolean }>;
  galaxies: {
    name: string;
    width: number;
    height: number;
    /** Bytes into library.bin: angle, arm distance, centre and usable bits. */
    offset: number;
    /** Bytes into library.bin, per channel the galaxy has. */
    channels: Record<DustPatchesChannel, number>;
    wind: number;
    centreX: number;
    centreY: number;
    cellKpc: number;
  }[];
};
