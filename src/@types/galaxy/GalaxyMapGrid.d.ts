/** `polar`: rings log-spaced from `rMin` to radius 1, column 0 at angle 0. `square`: over -1..1. */
export type GalaxyMapGrid =
  | {
      readonly kind: 'polar';
      readonly columns: number;
      readonly rings: number;
      readonly rMin: number;
    }
  | { readonly kind: 'square'; readonly size: number };
