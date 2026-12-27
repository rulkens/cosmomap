#!/usr/bin/env node
/**
 * fetchNebulaImages — download each nebula recipe's press image to
 * `data/raw/nebulae/<id>/`. A file that is already there is left alone.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { NebulaRecipe } from '../../src/@types/data/nebula/NebulaRecipe';

const RECIPE_ROOT = resolve('data/nebulae');

async function fetchImage(id: string): Promise<void> {
  const recipe = JSON.parse(
    readFileSync(join(RECIPE_ROOT, id, 'recipe.json'), 'utf8'),
  ) as NebulaRecipe;
  const { file, url } = recipe.image;
  const dir = join(rawDataPath('nebula.dir'), id);
  const outPath = join(dir, file);
  if (existsSync(outPath)) {
    console.log(`fetchNebulaImages: ${outPath} exists, nothing to do`);
    return;
  }
  console.log(`fetchNebulaImages: GET ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`fetchNebulaImages: ${response.status} ${response.statusText}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const expected = Number(response.headers.get('content-length') ?? bytes.length);
  if (bytes.length !== expected) {
    throw new Error(`fetchNebulaImages: ${bytes.length} of ${expected} bytes, truncated transfer?`);
  }
  mkdirSync(dir, { recursive: true });
  // Renamed into place, so an interrupted write never passes the exists check above.
  writeFileSync(`${outPath}.part`, bytes);
  renameSync(`${outPath}.part`, outPath);
  console.log(`fetchNebulaImages: wrote ${outPath} (${(bytes.length / 1e6).toFixed(1)} MB)`);
}

for (const id of readdirSync(RECIPE_ROOT)) await fetchImage(id);
