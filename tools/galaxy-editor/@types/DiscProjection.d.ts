import type { DiscMark } from './DiscMark';

/** One picture's mapping between the disc plane and its own pixels. */
export type DiscProjection = {
  /** Null where the point cannot be drawn. */
  readonly toScreen: (angle: number, radius: number) => readonly [number, number] | null;
  /** `near` picks the turn and, on a folded disc, the sheet. Null near edge-on. */
  readonly fromScreen: (x: number, y: number, near: DiscMark) => DiscMark | null;
  /** Horizontal period when angle runs across; null otherwise. */
  readonly wrap: number | null;
};
