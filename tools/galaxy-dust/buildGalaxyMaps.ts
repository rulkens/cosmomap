/**
 * buildGalaxyMaps — each document's maps file, `<dir>/documents/<id>.maps.bin`, from the pictures
 * in `<dir>/maps/<id>/`. A document with `file: null` has none.
 * Usage: npm run build-galaxy-maps -- [--dir <galaxy-dust>] [id…]
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { rawDataPath } from '../utils/io/rawDataRegistry';
import { buildGalaxyMapsFile } from './utils/buildGalaxyMapsFile';

const argv = process.argv.slice(2);
const at = argv.indexOf('--dir');
const dustDir = at < 0 ? rawDataPath('galaxy-dust.dir') : argv[at + 1]!;
const named = argv.filter((_, i) => at < 0 || (i !== at && i !== at + 1));
const documents = join(dustDir, 'documents');

const ids = readdirSync(documents).flatMap((file) =>
  file.endsWith('.json') ? [file.slice(0, -'.json'.length)] : [],
);
let written = 0;
for (const id of named.length > 0 ? named : ids) {
  try {
    const path = join(documents, `${id}.json`);
    if (await buildGalaxyMapsFile(path, join(dustDir, 'maps', id))) written++;
  } catch (error) {
    console.log(id, `refused: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
console.log(written, 'maps files');
