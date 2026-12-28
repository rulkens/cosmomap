import type { RgbaImage } from '../bench/RgbaImage';

/** What the bench (`bench/`) needs of a live engine beyond its public handle. */
export type GalaxyBenchHooks = {
  /** True once two frames running had nothing left to build, bake, upload or read back. */
  settled(): boolean;
  /** Resolves when the GPU has drained everything submitted so far. */
  drain(): Promise<undefined>;
  /**
   * Replaces the generated ISM map until passed null. One channel a texel is dust (also written
   * to gas, which orientation reads; stars and activity stay generated); four are gas, stars,
   * activity, dust. Takes effect over the next settle, and survives regenerations.
   */
  substituteIsmMap(map: Float32Array | null): void;
  /** The ISM map texture as the GPU holds it now: 4 floats a texel, row = ring. */
  readIsmMap(): Promise<RgbaImage>;
  /** The dust column target as the last frame left it: four depth-slice optical depths a pixel. */
  readDustMap(): Promise<RgbaImage>;
  /** The ISM map's log-radial bounds in units of the disc's outer radius. */
  ismMapGrid(): { rMin: number; rMax: number; outerRadius: number };
  /** Disc-plane point on the first spiral arm's ridge at `radius` model units. */
  armPoint(radius: number): [number, number, number];
};
