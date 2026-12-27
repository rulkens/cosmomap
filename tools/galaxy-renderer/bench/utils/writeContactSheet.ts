import sharp from 'sharp';

const TILE = 400;
const LABEL = 22;

/** Labelled tiles in a near-square grid; the first is the reference when there is one. */
export async function writeContactSheet(
  tiles: readonly { label: string; path: string }[],
  out: string,
): Promise<undefined> {
  const columns = Math.ceil(Math.sqrt(tiles.length));
  const rows = Math.ceil(tiles.length / columns);
  const composites = await Promise.all(
    tiles.map(async ({ label, path }, i) => {
      const image = await sharp(path)
        .resize(TILE, TILE, { fit: 'contain', background: '#000' })
        .removeAlpha()
        .png({ compressionLevel: 1 })
        .toBuffer();
      const text = Buffer.from(
        `<svg width="${TILE}" height="${LABEL}"><text x="4" y="16" font-family="Helvetica" font-size="15" fill="#fff">${label}</text></svg>`,
      );
      const left = (i % columns) * TILE;
      const top = Math.floor(i / columns) * (TILE + LABEL);
      return [
        { input: text, left, top },
        { input: image, left, top: top + LABEL },
      ];
    }),
  );
  await sharp({
    create: {
      width: columns * TILE,
      height: rows * (TILE + LABEL),
      channels: 3,
      background: '#222',
    },
  })
    .composite(composites.flat())
    .png({ compressionLevel: 3 })
    .toFile(out);
}
