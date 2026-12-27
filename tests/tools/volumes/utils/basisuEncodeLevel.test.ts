import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { basisuEncodeLevel } from '../../../../tools/volumes/utils/basisuEncodeLevel';
import { BASISU_ARGS } from '../../../../tools/volumes/data/basisuArgs';
import { DDS_DX10_HEADER_BYTES } from '../../../../tools/volumes/data/ddsDx10HeaderBytes';
import { KTX2_LEVEL0_INDEX } from '../../../../tools/volumes/data/ktx2Level0Index';
import { RGBA_PNG } from '../../../../tools/volumes/data/rgbaPng';

const SIDE = 12;
const missing = spawnSync('basisu', ['-version']).error !== undefined;
if (missing) console.warn('basisuEncodeLevel.test: skipped, no basisu on PATH');

/** The first texel basisu decodes from `blocks`, spliced into a container it wrote itself. */
function decode(blocks: Uint8Array, format: 'astc6' | 'bc7'): number[] {
  const dir = mkdtempSync(join(tmpdir(), 'basisu-decode-'));
  const run = (args: string[]) => execFileSync('basisu', args, { cwd: dir, stdio: 'ignore' });
  try {
    const blank = { width: SIDE, height: SIDE, data: Buffer.alloc(SIDE * SIDE * 4) };
    writeFileSync(join(dir, 'blank.png'), PNG.sync.write(blank, RGBA_PNG));
    const { flags, ext } = BASISU_ARGS[format];
    run([...flags, '-tex_type', '2darray', 'blank.png', '-output_file', `level.${ext}`]);
    const file = readFileSync(join(dir, `level.${ext}`));
    file.set(
      blocks,
      ext === 'dds' ? DDS_DX10_HEADER_BYTES : Number(file.readBigUInt64LE(KTX2_LEVEL0_INDEX)),
    );
    writeFileSync(join(dir, `level.${ext}`), file);
    run(['-unpack', '-no_ktx', `level.${ext}`]);
    // A .dds unpacks to what it holds as RGBA32; a .ktx2 names the block format it holds.
    const held = ext === 'dds' ? '_rgba_RGBA32_' : '_rgba_ASTC_LDR_6X6_';
    const png = readdirSync(dir).find((name) => name.includes(held))!;
    return [...PNG.sync.read(readFileSync(join(dir, png))).data.subarray(0, 4)];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe.skipIf(missing)('basisuEncodeLevel', () => {
  it.each(['astc6', 'bc7'] as const)(
    'keeps four channels apart and in order (%s)',
    async (format) => {
      // Gas has colour where extinction (alpha) is 0: the second level.
      for (const texel of [
        [200, 120, 40, 90],
        [30, 220, 140, 0],
      ]) {
        const codes = Uint8Array.from({ length: SIDE * SIDE * 4 }, (_, i) => texel[i % 4]!);
        const decoded = decode(await basisuEncodeLevel(codes, [SIDE, SIDE, 1], format), format);
        decoded.forEach((code, c) => expect(Math.abs(code - texel[c]!)).toBeLessThanOrEqual(4));
      }
    },
  );
});
