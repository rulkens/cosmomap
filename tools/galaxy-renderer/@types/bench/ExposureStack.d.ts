/** One view at rising exposures, each an RGBA8 square. */
export type ExposureStack = readonly {
  readonly rgba: Uint8Array;
  readonly exposure: number;
}[];
