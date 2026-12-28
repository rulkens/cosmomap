/** Everything `compareDustDescriptors` needs from one map; cache the reference's. */
export type DustDescriptor = {
  /** Band-pass images of the locally normalised column, finest first. */
  readonly bands: readonly Float32Array[];
  /** 1 on the measured annulus pixels of the work grid. */
  readonly mask: Uint8Array;
  /** Band standard deviation with the noise removed, and its jackknife standard error. */
  readonly contrast: readonly number[];
  readonly contrastError: readonly number[];
  /** Fraction of each band's variance that is pixel noise. */
  readonly noiseShare: readonly number[];
  readonly usable: readonly boolean[];
  /** Finest band the filament statistics were measured at. */
  readonly minBand: number;
  /** Only descriptors of one work radius compare. */
  readonly workRadius: number;
  /** 64 quantiles of the column over its local mean. */
  readonly quantiles: Float32Array;
  /** 0..1, how elongated the fine structure is. */
  readonly coherence: number;
  /** Azimuthal mean column per radius bin over the annulus mean. */
  readonly radial: readonly number[];
  /** Mean ring-wise (p90 - p10) / mean at arm scale. */
  readonly armContrast: number;
};
