import type { PaintArm } from './PaintArm';

/** All the painter reads of a galaxy. Radii are shares of the outer radius. */
export type PaintDescription = {
  readonly arms: readonly PaintArm[];
  // 16 knots over ln radius: young, old, dust (ln).
  readonly py: ArrayLike<number>;
  readonly po: ArrayLike<number>;
  readonly pd: ArrayLike<number>;
  readonly kc: number; // colour shift with the young share
  readonly lop: ArrayLike<number>; // [young, old, dust][6 radii][cos, sin, cos2, sin2]
  readonly end: ArrayLike<number>; // reach, ln softness, 4 harmonics of the reach, twist
  /** `length` is the half length, `ratio` its width over that. */
  readonly bar?: { readonly angle: number; readonly length: number; readonly ratio: number };
};
