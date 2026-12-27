import type { MEASURED_WARPS } from '../measuredWarps.constants';

/** The JSON `fitReferenceGalaxy.ts` and `compareReferenceGalaxy.ts` read. */
export type ReferenceFitJob = {
  readonly name: string;
  readonly image: string;
  readonly centrePx: readonly [number, number];
  /** Pixels per guide radius, and the kpc that radius stands for. */
  readonly radiusPx: number;
  readonly radiusKpc: number;
  /** [x, y, r] in image pixels: not part of the disc. */
  readonly maskPx: readonly (readonly [number, number, number])[];
  /** `trace.json`, and the disc radius in pixels its curves are in units of. */
  readonly trace?: { readonly path: string; readonly radiusPx: number };
  readonly out: string;
  readonly work: string;
  readonly port: number;
  /** A preset whose dust, galaxy and look are kept, and only the light fitted again. */
  readonly preset?: string;
  /** `bench transmit`'s `T-<av>.f32` of the galaxy's document. */
  readonly transmission?: string;
  /** `[radius share, red, green, blue]` knots: the picture's light times these, ring by ring, where
   *  what the renderer shows of it (curve, shoulder, exposure) is not yet the picture. */
  readonly ringGain?: readonly (readonly [number, number, number, number])[];
  /** A galaxy's `measured/photoLight.json` whose maps the fit replaces. */
  readonly photoLight?: string;
  /** Its `MEASURED_WARPS` row. */
  readonly warp: keyof typeof MEASURED_WARPS;
  readonly dustGen: Record<string, number>;
  readonly render: Record<string, number | boolean>;
  /** Overrides of the tuning's `dust` section. */
  readonly dustLook: Record<string, number>;
  /** How much of the picture's compact points becomes young light, which the knots are cut from. */
  readonly spotGain: number;
  /**
   * Picture's thread depth to column: noise floor, and the radius share past which the picture is
   * too dark to read, where the dust is unmeasured and filled in along the arms.
   */
  readonly dust: { readonly floor: number; readonly readable: number };
};
