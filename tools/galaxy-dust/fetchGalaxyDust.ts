/**
 * fetchGalaxyDust — download the files of `galaxy_dust.seed.json` into
 * `data/raw/galaxy-dust/<id>/`. A partial download resumes from its `.part`;
 * a `stable`
 * file pins a `.sha256` sidecar that later runs must match. Cutout and query
 * services stamp each answer, so those are kept once present.
 * Usage: npx tsx tools/galaxy-dust/fetchGalaxyDust.ts [id…]
 */
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout } from 'node:timers/promises';

import { sha256OfFile } from '../fetch/fetchCosmicflows4';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import { readSha256Sidecar } from '../utils/io/readSha256Sidecar';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';
import { fitsSciEnd } from './fitsSciEnd';

/** Archives are shared services: few requests at once, and a generic client name. */
const PARALLEL_DOWNLOADS = 2;
const USER_AGENT = 'astro-cutout-client/1.0';
const RATE_LIMIT_WAIT_MS = 90_000;
const RATE_LIMIT_TRIES = 5;

/** `limit` stops the file short of its end. */
async function download(url: string, dest: string, limit?: number): Promise<void> {
  const part = `${dest}.part`;
  const from = existsSync(part) ? statSync(part).size : 0;
  const headers: Record<string, string> = { 'User-Agent': USER_AGENT };
  if (from > 0 || limit) headers.Range = `bytes=${from}-${limit ? limit - 1 : ''}`;
  let response = await fetch(url, { headers });
  // The cutout service rate-limits; wait it out instead of hammering.
  for (let tries = 1; response.status === 429 && tries <= RATE_LIMIT_TRIES; tries++) {
    await setTimeout(RATE_LIMIT_WAIT_MS);
    response = await fetch(url, { headers });
  }
  if (!response.ok || !response.body) {
    // 416: the .part is already whole or stale; start over on the next run.
    if (response.status === 416) rmSync(part);
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  await pipeline(
    Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
    createWriteStream(part, { flags: response.status === 206 ? 'a' : 'w' }),
  );
  renameSync(part, dest);
}

async function fetchFile(id: string, file: GalaxyDustSeedEntry['files'][number]): Promise<void> {
  const dir = join(rawDataPath('galaxy-dust.dir'), id);
  const dest = join(dir, file.name);
  const expected = file.stable ? readSha256Sidecar(dest) : null;
  if (existsSync(dest) && (expected === null || (await sha256OfFile(dest)) === expected)) return;
  if (!file.url) {
    console.warn(`fetchGalaxyDust: ${id}/${file.name} is owner-supplied; place it by hand`);
    return;
  }
  mkdirSync(dir, { recursive: true });
  await download(file.url, dest, file.sciOnly && (await fitsSciEnd(file.url)));
  if (file.stable) {
    const digest = await sha256OfFile(dest);
    if (expected !== null && digest !== expected) {
      throw new Error(`fetchGalaxyDust: ${id}/${file.name} sha256 ${digest} ≠ pinned ${expected}`);
    }
    writeFileSync(`${dest}.sha256`, `${digest}  ${basename(dest)}\n`);
  }
  console.log(`fetchGalaxyDust: ${id}/${file.name} ${(statSync(dest).size / 1e6).toFixed(1)} MB`);
}

async function main(): Promise<void> {
  const seed = JSON.parse(
    readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
  ) as GalaxyDustSeedEntry[];
  const wanted = process.argv.slice(2);
  const queue = seed
    .filter((entry) => wanted.length === 0 || wanted.includes(entry.id))
    .flatMap((entry) => entry.files.map((file) => ({ id: entry.id, file })));
  let failures = 0;
  await Promise.all(
    Array.from({ length: PARALLEL_DOWNLOADS }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        await fetchFile(job.id, job.file).catch((error: unknown) => {
          failures += 1;
          console.error(`fetchGalaxyDust: ${job!.id}/${job!.file.name}: ${String(error)}`);
        });
      }
    }),
  );
  if (failures > 0) process.exitCode = 1;
}

await main();
