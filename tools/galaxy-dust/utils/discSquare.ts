import sharp from 'sharp';

/** The square of side `2 * half` pixels about `centre`, black beyond the picture, as PNG. */
export async function discSquare(
  image: string | { data: Buffer; width: number; height: number },
  [cx, cy]: readonly [number, number],
  half: number,
): Promise<Buffer> {
  const source =
    typeof image === 'string'
      ? sharp(image)
      : sharp(image.data, { raw: { width: image.width, height: image.height, channels: 3 } });
  const padded = await source
    .extend({ top: half, bottom: half, left: half, right: half, background: '#000' })
    .png()
    .toBuffer();
  return sharp(padded)
    .extract({ left: cx, top: cy, width: 2 * half, height: 2 * half })
    .png()
    .toBuffer();
}
