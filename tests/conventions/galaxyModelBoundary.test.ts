/**
 * The galaxy models stay separable: the tools they share (`splats/`, `models/build/`)
 * know no model, and no model knows another.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const LAYER = 'src/layers/milkyWay';
/** Folders of `models/` that serve every model; any other folder there is a model. */
const NOT_A_MODEL = ['@types', 'build', 'computes', 'data', 'passes', 'utils'];
const MODELS = readdirSync(join(LAYER, 'models'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !NOT_A_MODEL.includes(entry.name))
  .map((entry) => `models/${entry.name}`);
const BOUND = ['splats', 'models/build', ...MODELS];

const modelOf = (path: string): string | undefined =>
  MODELS.find((model) => path.startsWith(`${model}/`));

function crossings(folder: string): string[] {
  return readdirSync(join(LAYER, folder), { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name))
    .flatMap((name) => {
      const file = join(LAYER, folder, name);
      const imports = readFileSync(file, 'utf8').matchAll(/(?:from |import\()'(\.[^']+)'/g);
      return [...imports]
        .map(([, spec]) => relative(LAYER, join(dirname(file), spec!)))
        .filter((target) => modelOf(target) !== undefined && modelOf(target) !== folder)
        .map((target) => `${folder}/${name} -> ${target}`);
    });
}

describe('galaxy model boundary', () => {
  it('finds the models', () => {
    expect(MODELS.length).toBeGreaterThanOrEqual(2);
  });

  it.each(BOUND)('%s imports no other model', (folder) => {
    expect(crossings(folder)).toEqual([]);
  });
});
