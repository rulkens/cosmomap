#!/usr/bin/env node
/**
 * `npm run bake-nebula -- <id> [--finest 0|2 | --draft]`: fills the Python bake's paths from the registry
 * and the distance from the structure seed row of the same id. Python is `$NEBULA_PYTHON`, else
 * the `.venv` of this checkout or of the main checkout a worktree belongs to. `--draft` bakes the
 * recipe in the cache's `draft/` into that folder, and writes the levels a browser can upload.
 */

import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { parseStructureSeed } from '../parsers/parseStructureSeed';
import { findByIdOrThrow } from '../../src/utils/object/findByIdOrThrow';
import { lengthToMpc } from '../../src/utils/math/lengthToMpc';
import { SCALE_UNITS } from '../../src/data/scaleUnits';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import { buildNebulaDraft } from './buildNebulaDraft';
import { parseNebulaRecipe } from './parseNebulaRecipe';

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
  options: {
    finest: { type: 'string', default: '2' },
    draft: { type: 'boolean', default: false },
  },
  allowPositionals: true,
});
const [id] = positionals;
if (!id) throw new Error('usage: npm run bake-nebula -- <id> [--finest 0|2 | --draft]');
if (values.draft && values.finest !== '2') {
  throw new Error('bakeNebula: a draft is the coarse bake; drop --finest');
}

const out = join(rawDataPath('nebula.cache-dir'), id, values.draft ? 'draft' : '');
const recipePath = join(values.draft ? out : resolve('data/nebulae', id), 'recipe.json');
const recipe = parseNebulaRecipe(JSON.parse(readFileSync(recipePath, 'utf8')));
const imagePath = join(rawDataPath('nebula.dir'), id, recipe.image.file);
if (!existsSync(imagePath)) {
  throw new Error(`bakeNebula: ${imagePath} is missing; run npm run fetch-nebula-images`);
}
const seed = parseStructureSeed(readFileSync(rawDataPath('structures.seed'), 'utf8'));
const row = findByIdOrThrow(seed, id, 'bakeNebula: structure seed');

// The last draft's sidecar would pass for this one's if the run stopped after its bake.json.
if (values.draft) rmSync(join(out, 'sidecar.json'), { force: true });

const python = spawn(
  findPython(),
  [
    '-I',
    resolve('tools/nebulae/bake/bake.py'),
    ...['--recipe', recipePath, '--image', imagePath],
    ...['--out', out],
    ...['--distance-pc', String(lengthToMpc(row.distance) / SCALE_UNITS.PC_TO_MPC)],
    ...['--finest', values.finest],
  ],
  { stdio: 'inherit' },
);
// The workbench stops a bake by stopping this process; the GPU job must go with it.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => python.kill(signal));
}
const status = await new Promise<number | null>((done, fail) => {
  python.once('error', fail);
  python.once('close', done);
});
if (status !== 0) process.exit(status ?? 1);
if (values.draft) buildNebulaDraft(id);
