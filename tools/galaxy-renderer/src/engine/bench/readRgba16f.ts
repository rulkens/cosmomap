import type { RgbaImage } from '../../../@types/bench/RgbaImage';
import { f16ToFloat } from '../../../../../packages/shared/src/utils/math/f16ToFloat';

const BYTES_PER_TEXEL = 8;

/** One-shot CPU copy of a 2D rgba16float texture (needs COPY_SRC), decoded to floats. */
export async function readRgba16f(device: GPUDevice, texture: GPUTexture): Promise<RgbaImage> {
  const { width, height } = texture;
  const bytesPerRow = Math.ceil((width * BYTES_PER_TEXEL) / 256) * 256;
  const buffer = device.createBuffer({
    label: 'galaxy:benchReadback',
    size: bytesPerRow * height,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  });
  const enc = device.createCommandEncoder({ label: 'galaxy:benchReadback' });
  enc.copyTextureToBuffer({ texture }, { buffer, bytesPerRow }, [width, height]);
  device.queue.submit([enc.finish()]);
  await buffer.mapAsync(GPUMapMode.READ);
  const raw = new Uint16Array(buffer.getMappedRange());
  const data = new Float32Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const from = (row * bytesPerRow) / 2;
    for (let i = 0; i < width * 4; i++) data[row * width * 4 + i] = f16ToFloat(raw[from + i]!);
  }
  buffer.unmap();
  buffer.destroy();
  return { width, height, data };
}
