/** A stack of equally sized images, channel by channel, row-major. */
export type ArmNetPlanes = {
  readonly channels: number;
  readonly height: number;
  readonly width: number;
  readonly data: Float32Array;
};
