/** One body of gas in a nebula recipe, placed in depth by points read off the image. */
export type NebulaRecipeLayer = {
  readonly name: string;
  readonly basis: 'measured' | 'modelled';
  /** The paper, or why this depth was chosen. */
  readonly source: string;
  /** Image px and pc towards the Sun from the cluster plane. */
  readonly points: readonly (readonly [x: number, y: number, zPc: number])[];
  /** Claims the pixels inside it for this layer. */
  readonly outline?: readonly (readonly [x: number, y: number])[];
  /** A layer that continues behind this one, so this one cuts no hole in it. */
  readonly over?: string;
};
