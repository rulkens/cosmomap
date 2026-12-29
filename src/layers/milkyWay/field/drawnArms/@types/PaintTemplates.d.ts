/** `templates.json`: what a galaxy with no photo borrows from fitted ones. */
export type PaintTemplates = {
  /** How a value wanders knot to knot about its arm's mean. */
  readonly wander: Readonly<
    Record<'off' | 'dw', { readonly spread: number; readonly memory: number }>
  >;
  readonly galaxies: Readonly<
    Record<
      string,
      {
        readonly py: readonly number[];
        readonly po: readonly number[];
        readonly pd: readonly number[];
        readonly kc: number;
        readonly lop: readonly (readonly (readonly number[])[])[];
        readonly end: readonly number[];
        readonly arms: readonly Readonly<Record<'ad' | 'off' | 'dw', number>>[];
      }
    >
  >;
};
