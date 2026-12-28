/** A galaxy's disc resampled onto the network's input grid: linear brightness and what was seen. */
export type ArmDisc = {
  readonly value: Float32Array;
  readonly covered: Uint8Array;
};
