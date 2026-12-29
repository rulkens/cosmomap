import type { GalaxyBulgeShell } from './GalaxyBulgeShell';

export type GalaxyBulge = {
  readonly light: number;
  readonly radius: number; // half its light, seen face-on
  readonly flattening: number; // polar over equatorial
  readonly gr: number;
  readonly shells: readonly GalaxyBulgeShell[];
};
