import type { GalaxyBarBlob } from './GalaxyBarBlob';

export type GalaxyBar = {
  readonly light: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly angle: number; // radians, atan2(z, x)
  readonly gr: number;
  readonly blobs: readonly GalaxyBarBlob[];
};
