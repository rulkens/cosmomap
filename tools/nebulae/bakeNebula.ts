#!/usr/bin/env node
/**
 * `npm run bake-nebula -- <id> [--finest 0|2]` — fills the Python bake's paths from the registry
 * and the distance from the structure seed row of the same id. Python is `$NEBULA_PYTHON`, else
 * the `.venv` of this checkout or of the main checkout a worktree belongs to.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { parseStructureSeed } from '../parsers/parseStructureSeed';
import { findByIdOrThrow } from '../../src/utils/object/findByIdOrThrow';
import { lengthToMpc } from '../../src/utils/math/lengthToMpc';
import { SCALE_UNITS } from '../../src/data/scaleUnits';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { NebulaRecipe } from '../../src/@types/data/nebula/NebulaRecipe';

const VENV_PYTHON = '.venv/bin/python';

/** A worktree's `.git` is a file naming `<main>/.git/worktrees/<name>`. */
function mainCheckout(): string | null {
  if (!statSync('.git').isFile()) return null;
  const gitDir = /^gitdir: (.+)$/m.exec(readFileSync('.git', 'utf8'))?.[1];
  return gitDir ? resolve(gitDir, '../../..') : null;
}

function findPython(): string {
  const main = mainCheckout();
  const found = [
    process.env.NEBULA_PYTHON,
    resolve(VENV_PYTHON),
    main && join(main, VENV_PYTHON),
  ].find((path): path is string => !!path && existsSync(path));
  if (!found) {
    throw new Error(`bakeNebula: no ${VENV_PYTHON}; set NEBULA_PYTHON to one with torch`);
  }
  return found;
}

const { values, positionals } = parseArgs({
  options: { finest: { type: 'string', default: '2' } },
  allowPositionals: true,
});
const [id] = positionals;
if (!id) throw new Error('usage: npm run bake-nebula -- <id> [--finest 0|2]');

const recipePath = resolve('data/nebulae', id, 'recipe.json');
const recipe = JSON.parse(readFileSync(recipePath, 'utf8')) as NebulaRecipe;
const imagePath = join(rawDataPath('nebula.dir'), id, recipe.image.file);
if (!existsSync(imagePath)) {
  throw new Error(`bakeNebula: ${imagePath} is missing; run npm run fetch-nebula-images`);
}
const seed = parseStructureSeed(readFileSync(rawDataPath('structures.seed'), 'utf8'));
const row = findByIdOrThrow(seed, id, 'bakeNebula: structure seed');

const { status } = spawnSync(
  findPython(),
  [
    '-I',
    resolve('tools/nebulae/bake/bake.py'),
    ...['--recipe', recipePath, '--image', imagePath],
    ...['--out', join(rawDataPath('nebula.cache-dir'), id)],
    ...['--distance-pc', String(lengthToMpc(row.distance) / SCALE_UNITS.PC_TO_MPC)],
    ...['--finest', values.finest],
  ],
  { stdio: 'inherit' },
);
process.exit(status ?? 1);
