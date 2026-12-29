/** What Map trades for speed. */
export type MapQuality = {
  readonly light: number; // screen divisors
  readonly dust: number;
  readonly glow: number;
  readonly nearClouds: boolean;
  readonly cloudShapeSize: number;
  readonly nearWindowSize: number;
  readonly lightMapSize: number; // texels a side, a power of two
};
