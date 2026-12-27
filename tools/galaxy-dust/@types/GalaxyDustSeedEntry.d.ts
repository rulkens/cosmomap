/** One row of `data/seeds/galaxy_dust.seed.json`: a galaxy, its sky geometry and its source files. */
export type GalaxyDustSeedEntry = {
  readonly id: string;
  /** Catalogue name; two rows of one galaxy (two methods) share it and their held-out flag. */
  readonly galaxy: string;
  readonly name: string;
  readonly type: string;
  /** Published Hubble code of a galaxy that is assembled into a document. */
  readonly hubbleType?: string;
  readonly heldOut: boolean;
  readonly method:
    | 'jwst-pah'
    | 'optical-attenuation'
    | 'optical-ellipse'
    | 'infrared-nonstellar'
    | 'far-infrared'
    | 'emission-luminance'
    | 'arms-only';
  /** Absent on an owner-supplied image, which is located by `centrePx` instead. */
  readonly raDeg?: number;
  readonly decDeg?: number;
  readonly centrePx?: readonly [number, number];
  /** Owner images only: [x, y, radius] circles cut from the coverage (a companion, a label). */
  readonly maskPx?: readonly (readonly [number, number, number])[];
  readonly inclinationDeg: number;
  /** No disc to deproject (edge-on, or dust that is no disc): the map stays in the sky plane. */
  readonly skyPlane?: true;
  /** Major axis, degrees east of north. */
  readonly positionAngleDeg: number;
  readonly distanceMpc: number | null;
  readonly r25Arcsec?: number;
  readonly geometrySource: string;
  readonly pixelScaleArcsec: number | null;
  /** Source pixels from the centre to radius 1 of the column map, along the major axis. */
  readonly discRadiusPx: number;
  /** `starlight`'s share in `image`, where it is not Spitzer 8 um over 3.6 um. */
  readonly starlightShare?: number;
  /** Infrared galaxies (buildInfraredGalaxy.py): rings of the light map, companions to fill as
   * [ra, dec, radius arcsec], published mean A_V, and observed g-r of the old stars and of the whole. */
  readonly mapRings?: number;
  readonly companions?: readonly (readonly [number, number, number])[];
  readonly meanAv?: number;
  readonly oldGr?: number;
  readonly totalGr?: number;
  /** An arm's or ring's 3.4 um light over that between them, measured along the major axis. */
  readonly armOldRatio?: number;
  /** Work-grid pixels per disc radius where the extractor's 1200 would lose the mosaic's detail. */
  readonly workPx?: number;
  /** A single field, not centred on the galaxy: texture data, with a square map only. */
  readonly patch?: true;
  /** The sky level as a percentile of the mosaic itself, where no off field is free of the galaxy. */
  readonly skyPercentile?: number;
  /** Subtract a smooth floor fitted to the mosaic, where its background steps between tiles. */
  readonly skyFloor?: true;
  readonly files: readonly {
    readonly name: string;
    /** `starlight` is the image taken out of the dust one; `light` the g,r cube the light guide reads;
     * `young` the ultraviolet the young light is read from. */
    readonly role: 'image' | 'starlight' | 'stars' | 'sky' | 'light' | 'young';
    /** Absent on an owner-supplied file: place it by hand. */
    readonly url?: string;
    /** The archive serves the same bytes every time, so a `.sha256` sidecar is pinned. */
    readonly stable?: true;
    /** Download the FITS only up to the end of its SCI extension, a sixth of a JWST mosaic. */
    readonly sciOnly?: true;
    readonly licence: string;
    readonly credit: string;
  }[];
};
