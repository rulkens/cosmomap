/** A face-on dust image (bright = more column) with its disc located in it. */
export type DustScoreImage = {
  readonly width: number;
  readonly height: number;
  /** Row-major, linear in column; the overall scale is irrelevant. */
  readonly column: Float32Array;
  /** Non-zero where `column` was measured; absent = everywhere. */
  readonly validity?: Uint8Array;
  /** Disc centre and outer radius, in pixels of this image. */
  readonly centerX: number;
  readonly centerY: number;
  readonly radius: number;
  /** Gaussian blur already baked into the source, as sigma / disc radius; finer bands are not scored. */
  readonly blurSigma?: number;
};
