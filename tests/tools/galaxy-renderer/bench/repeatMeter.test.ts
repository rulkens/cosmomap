import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';

const METER = resolve(
  import.meta.dirname,
  '../../../../tools/galaxy-renderer/bench/repeatMeter.py',
);
const SIDE = 768;
// The meter is a `uv run --script`; CI has no uv, so this runs on developer machines only.
const HAS_UV = spawnSync('uv', ['--version']).status === 0;

/** Soft noise from a fixed seed: blobs a few pixels wide, which return every `period` pixels. */
function noise(period: number, contrast: number): Float64Array {
  let state = 7;
  const random = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
  const tile = Float64Array.from({ length: period * period }, () => random() - 0.5);
  const out = new Float64Array(SIDE * SIDE);
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      let sum = 0;
      for (let dy = 0; dy < 4; dy++)
        for (let dx = 0; dx < 4; dx++)
          sum += tile[((y + dy) % period) * period + ((x + dx) % period)]!;
      out[y * SIDE + x] = 0.3 + (contrast * sum) / 4;
    }
  return out;
}

/** Two stars on an almost flat ground: a sharp autocorrelation peak that is no repeat. */
function twoStars(): Float64Array {
  const out = noise(SIDE, 0.01);
  for (const [cx, cy] of [
    [355, 400],
    [412, 384],
  ] as const)
    for (let y = cy - 8; y <= cy + 8; y++)
      for (let x = cx - 8; x <= cx + 8; x++)
        out[y * SIDE + x]! += 0.7 * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 4);
  return out;
}

describe.skipIf(!HAS_UV)('repeatMeter', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'repeat-meter-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  async function verdict(name: string, values: Float64Array): Promise<string> {
    const path = resolve(dir, `${name}.png`);
    const bytes = Uint8Array.from(values, (v) => Math.round(255 * Math.min(1, Math.max(0, v))));
    await sharp(bytes, { raw: { width: SIDE, height: SIDE, channels: 1 } })
      .png()
      .toFile(path);
    const run = spawnSync('uv', ['run', '--script', METER, path], { encoding: 'utf8' });
    if (run.status !== 0 && run.status !== 2) throw new Error(run.stderr);
    return `${run.status} ${run.stdout}`;
  }

  it('flags a planted repeat, and passes noise that never returns or two lone stars', async () => {
    expect(await verdict('repeating', noise(128, 0.5))).toMatch(/^2 REPEATS/);
    expect(await verdict('free', noise(SIDE, 0.5))).toMatch(/^0 ok/);
    expect(await verdict('stars', twoStars())).toMatch(/^0 ok/);
  }, 300_000);
});
