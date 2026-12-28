import type { DustPatchesChannel } from './DustPatchesChannel';

/** `public/lut/dustPatches/library.json`, written by tools/galaxy-dust/patches/export.py. */
export type DustPatchesManifest = {
  /** What a channel's byte spans: `min` (0) to `max`, evenly or in ln(1 + value). */
  channels: Record<DustPatchesChannel, { min?: number; max: number; log?: boolean }>;
  galaxies: {
    name: string;
    width: number;
    height: number;
    /** Bytes into library.bin: angle, arm distance, centre and usable bits; see export.py. */
    offset: number;
    /** Bytes into library.bin, per channel the galaxy has. */
    channels: Record<DustPatchesChannel, number>;
    wind: number;
    centreX: number;
    centreY: number;
    cellKpc: number;
  }[];
};
