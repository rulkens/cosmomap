import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';

/** What the donor writer reads of a row of `galaxy_dust_donors.seed.json`. */
export type GalaxyDonorSeedEntry = {
  readonly id: string;
  readonly galaxy: string;
  readonly pixelScaleArcsec: number;
  readonly discRadiusPx: number;
  /** A curator file a person corrected, and the radius in arcsec its unit disc stands for. */
  readonly userTrace?: { readonly file: string; readonly radiusArcsec: number };
  /** Corrections by eye: tracer curves dropped by index, curves added as `[x, y]` points. */
  readonly traceEdits?: {
    readonly drop?: readonly number[] | 'all';
    readonly add?: readonly {
      readonly kind: GalaxyCurve['kind'];
      readonly points: readonly (readonly [number, number])[];
    }[];
  };
};
