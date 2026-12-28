/** What a slider shows about how common its value is. */
export type ShapeHint = {
  /** Relative frequency along the slider's range, 0..1, evenly spaced. */
  readonly curve: readonly number[];
  readonly note: string;
};
