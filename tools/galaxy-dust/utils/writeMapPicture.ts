import sharp from 'sharp';

/** A map as a greyscale PNG, one pixel a cell, 16 bits deep for a `Uint16Array`; every code kept. */
export async function writeMapPicture(
  path: string,
  codes: Uint8Array | Uint16Array,
  width: number,
  height: number,
): Promise<void> {
  await sharp(codes, { raw: { width, height, channels: 1 } })
    .toColourspace(codes instanceof Uint16Array ? 'grey16' : 'b-w')
    .png()
    .toFile(path);
}
