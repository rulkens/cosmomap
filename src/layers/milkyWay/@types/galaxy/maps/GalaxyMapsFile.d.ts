/** The maps file beside a document: its bare name, and the bits it stores a 16-bit map's codes in. */
export type GalaxyMapsFile = {
  readonly name: string;
  readonly wideBits: number;
};
