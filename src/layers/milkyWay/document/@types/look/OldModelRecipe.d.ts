import type { SpiralRecipe } from './SpiralRecipe';

/** What Field and Sprites need to shape a galaxy and a `Galaxy` does not say. */
export type OldModelRecipe = {
  readonly arms: { readonly kind: 'curves' } | ({ readonly kind: 'spiral' } & SpiralRecipe);
  readonly bulgeFalloff: number;
  readonly irregularity: number;
  readonly youngStars: number;
  readonly metallicity: number;
  readonly scaleLength: number; // share of the outer radius
};
