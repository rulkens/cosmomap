export type SplatPipelineOptions = {
  readonly hdrFormat: GPUTextureFormat;
  /** Runs the fragment terms only Map needs: line light's dial and the per-ray dust slices. */
  readonly mapLanes: boolean;
};
