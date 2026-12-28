/** The light map's three layers (old, young and round-blurred old light) at `size` texels a side, mips down to four. */
export function lightMapDescriptor(size: number): GPUTextureDescriptor {
  return {
    size: [size, size, 3],
    format: 'rgb9e5ufloat',
    mipLevelCount: Math.log2(size) - 1,
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  };
}
