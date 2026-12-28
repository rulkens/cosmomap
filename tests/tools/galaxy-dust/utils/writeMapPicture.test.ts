/** Risk: sharp drops a picture to 8 bits or applies a gamma, and a galaxy is built from that. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { readMapPicture } from '../../../../tools/galaxy-dust/utils/readMapPicture';
import { writeMapPicture } from '../../../../tools/galaxy-dust/utils/writeMapPicture';

const folder = mkdtempSync(join(tmpdir(), 'map-picture-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe('writeMapPicture', () => {
  it('round-trips every value of a 16-bit greyscale PNG', async () => {
    const codes = Uint16Array.from({ length: 65536 }, (_, i) => i);
    const path = join(folder, 'wide.png');
    await writeMapPicture(path, codes, 512, 128);
    expect(await readMapPicture(path, 512, 128, true)).toEqual(codes);
    await expect(readMapPicture(path, 512, 128, false)).rejects.toThrow('wide.png');
  });

  it('round-trips every value of an 8-bit one, and refuses another size', async () => {
    const codes = Uint8Array.from({ length: 256 }, (_, i) => i);
    const path = join(folder, 'narrow.png');
    await writeMapPicture(path, codes, 16, 16);
    expect(await readMapPicture(path, 16, 16, false)).toEqual(codes);
    await expect(readMapPicture(path, 32, 8, false)).rejects.toThrow('32 x 8');
  });
});
