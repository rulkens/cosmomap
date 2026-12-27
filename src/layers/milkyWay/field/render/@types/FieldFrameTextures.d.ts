/** The textures a field draw binds that neither the field renderer nor the ISM owns: this view's dust targets and the baked noise volumes. */
export type FieldFrameTextures = {
  readonly dustMap: GPUTextureView;
  readonly dustTransmit: GPUTextureView;
  readonly dustNoise: GPUTexture;
  readonly warpNoise: GPUTexture;
  /** Only Field bakes it, and only its young and extras draws bind it. */
  readonly starGrain: GPUTexture | undefined;
};
