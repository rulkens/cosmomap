/** One Gaussian patch of a disc layout, in disc units (1 = the outer radius) on the XZ plane. */
export type GalaxyLayoutBlob = {
  readonly x: number;
  readonly z: number;
  /** Sigma along `angle`, and across it. */
  readonly major: number;
  readonly minor: number;
  readonly angle: number;
  /** Light or dust carried, in the unit of the list the blob is in. */
  readonly share: number;
};
