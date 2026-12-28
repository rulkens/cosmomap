/**
 * scoreGalaxyTraces — a tracer against the annotated galaxies. `tracedDir` holds `<id>.json`
 * (curves, or `{ curves }`), `truthDir` annotations `dust-<id>.json`. A set that holds a held-out
 * galaxy prints totals only.
 * Usage: npx tsx tools/galaxy-dust/scoreGalaxyTraces.ts <tracedDir> [truthDir]
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyCurve } from '../../src/@types/galaxy/GalaxyCurve';
import { parseGalaxyAnnotation } from '../utils/galaxyStructure/parseGalaxyAnnotation';
import { scoreTraceTallies } from '../utils/galaxyStructure/scoreTraceTallies';
import { tallyGalaxyTrace } from '../utils/galaxyStructure/tallyGalaxyTrace';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';

const [tracedDir, truthDir = rawDataPath('galaxy-structures.dir')] = process.argv.slice(2);
if (!tracedDir) throw new Error('usage: scoreGalaxyTraces.ts <tracedDir> [truthDir]');

const seed = JSON.parse(
  readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
) as GalaxyDustSeedEntry[];
const heldOut = new Set(seed.filter((e) => e.heldOut).map((e) => e.id));

// Only `dust-` files: the curator's famous galaxies lie in another disc plane.
const tallies = readdirSync(truthDir)
  .filter((f) => f.startsWith('dust-') && f.endsWith('.json'))
  .sort()
  .flatMap((file) => {
    const truth = parseGalaxyAnnotation(readFileSync(join(truthDir, file), 'utf8'));
    if (!truth.arms) return [];
    const id = file.slice('dust-'.length, -'.json'.length);
    const raw = JSON.parse(readFileSync(join(tracedDir, `${id}.json`), 'utf8')) as
      | GalaxyCurve[]
      | { curves: GalaxyCurve[] };
    const traced = Array.isArray(raw) ? raw : raw.curves;
    return [{ id, tally: tallyGalaxyTrace(traced, truth.arms) }];
  });

const totalsOnly = tallies.some((t) => heldOut.has(t.id));
const rows = [
  ...(totalsOnly ? [] : tallies.map((t) => ({ id: t.id, ...scoreTraceTallies([t.tally]) }))),
  { id: `TOTAL (${tallies.length})`, ...scoreTraceTallies(tallies.map((t) => t.tally)) },
];
console.table(
  Object.fromEntries(
    rows.map(({ id, ...score }) => [
      id,
      Object.fromEntries(
        Object.entries(score).map(([k, v]) => [k, v === null ? '-' : Number(v.toFixed(3))]),
      ),
    ]),
  ),
);
