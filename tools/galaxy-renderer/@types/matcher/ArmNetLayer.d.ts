/** One convolution with its batch norm already folded into weight and bias. */
export type ArmNetLayer = {
  readonly inputs: number;
  readonly outputs: number;
  readonly size: 1 | 3;
  /** [output][input][row][column]. */
  readonly weight: Float32Array;
  readonly bias: Float32Array;
};
