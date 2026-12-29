/** One curve as the painter reads it: knots evenly spaced along it, and a number per knot. */
export type PaintArm = {
  readonly a: ArrayLike<number>; // unwrapped angle
  readonly u: ArrayLike<number>; // ln radius
  readonly lw: ArrayLike<number>; // ln width
  readonly dw: ArrayLike<number>; // shift in ln width
  readonly ay: ArrayLike<number>; // young, old and dust amounts, before softplus
  readonly ao: ArrayLike<number>;
  readonly ad: ArrayLike<number>;
  readonly off: ArrayLike<number>; // widths the dust lies inward of the light
  readonly main: boolean; // an arm, not a spur or filament
};
