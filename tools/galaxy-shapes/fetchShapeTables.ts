/**
 * fetchShapeTables — downloads the VizieR tables behind the workbench's shape distributions into
 * `data/raw/galaxy-shapes/`; a file already there is kept.
 * Usage: npx tsx tools/galaxy-shapes/fetchShapeTables.ts
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { rawDataPath } from '../utils/io/rawDataRegistry';
import { SHAPE_TABLES } from './shapeTables.constants';

const dir = rawDataPath('galaxy-shapes.dir');
mkdirSync(dir, { recursive: true });

for (const [name, catalogue] of Object.entries(SHAPE_TABLES)) {
  const file = join(dir, `${name}.tsv`);
  if (existsSync(file)) continue;
  const query = new URLSearchParams({ '-source': catalogue, '-out.max': 'unlimited' });
  const url = `https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?${query}&-out.all`;
  const response = await fetch(url, { headers: { 'User-Agent': 'astro-table-client/1.0' } });
  const text = await response.text();
  if (!response.ok || !text.includes('#Table')) throw new Error(`no table from ${url}`);
  writeFileSync(file, text);
  console.log(name, text.length);
}
