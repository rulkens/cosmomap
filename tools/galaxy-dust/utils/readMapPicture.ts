import sharp from 'sharp';

/**
 * `writeMapPicture` backwards. The picture is the map's source, so one of another size or depth, or
 * in colour, is refused.
 */
export async function readMapPicture(
  path: string,
  width: number,
  height: number,
  wide: boolean,
): Promise<Uint8Array | Uint16Array> {
  const found = await sharp(path).metadata();
  const depth = wide ? 'ushort' : 'uchar';
  if (
    found.width !== width ||
    found.height !== height ||
    found.depth !== depth ||
    found.channels !== 1
  ) {
    throw new Error(
      `${path}: ${width} x ${height} grey ${depth} expected, ${found.width} x ${found.height} ` +
        `${found.channels}-channel ${found.depth} found`,
    );
  }
  // Without the colourspace sharp hands back 8-bit sRGB.
  const data = await sharp(path)
    .toColourspace(wide ? 'grey16' : 'b-w')
    .raw({ depth })
    .toBuffer();
  const bytes = new Uint8Array(data);
  return wide ? new Uint16Array(bytes.buffer) : bytes;
}
