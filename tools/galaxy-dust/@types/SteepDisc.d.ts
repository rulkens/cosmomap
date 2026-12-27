/** A steeply seen disc as published: what writeSteepDisc.ts builds it from. */
export type SteepDisc = {
  readonly scaleKpc: number;
  readonly bulgeShare: number;
  readonly gr?: number; // of the disc, when the fit in projection cannot tell it
  readonly heightKpc?: number; // the disc's exponential scale height, when published
  readonly ring?: { readonly radiusKpc: number; readonly widthKpc: number };
  readonly from: string;
};
