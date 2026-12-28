const BLOCK = 2880;

/**
 * Byte length of a remote JWST mosaic up to the end of its SCI extension, the first after the
 * data-less primary header. The variance and context planes behind it are not used.
 */
export async function fitsSciEnd(url: string): Promise<number> {
  const response = await fetch(url, {
    headers: { Range: `bytes=0-${64 * BLOCK - 1}`, 'User-Agent': 'astro-cutout-client/1.0' },
  });
  const head = Buffer.from(await response.arrayBuffer()).toString('latin1');
  const cards = new Map<string, string>();
  let ends = 0;
  for (let at = 0; at + 80 <= head.length; at += 80) {
    const card = head.slice(at, at + 80);
    if (ends === 1) cards.set(card.slice(0, 8).trim(), card.slice(10).split('/')[0]!.trim());
    if (card.trimEnd() !== 'END') continue;
    if (++ends < 2) continue;
    if (!cards.get('EXTNAME')?.includes('SCI')) break;
    const bytes =
      (Math.abs(Number(cards.get('BITPIX'))) / 8) *
      Number(cards.get('NAXIS1')) *
      Number(cards.get('NAXIS2'));
    return Math.ceil((at + 80) / BLOCK) * BLOCK + Math.ceil(bytes / BLOCK) * BLOCK;
  }
  throw new Error(`fitsSciEnd: no SCI extension at the start of ${url}`);
}
