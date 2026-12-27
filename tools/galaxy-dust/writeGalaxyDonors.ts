/**
 * writeGalaxyDonors — what an invented spiral borrows from each measured one: its bulge, bar, mean
 * dust A_V, and how much of its disc the dust image covers.
 * A donor is `<root>/<id>/derived/{column.f32,column.json,coverage.u8,light.json,trace.json}`, or
 * `<root>/<id>/{guide.u8,coverage.u8,light.json,trace.json}` listed in `<root>/index.json`. The
 * first root to hold an id wins. Run prettier on the file written.
 * Usage: npx tsx tools/galaxy-dust/writeGalaxyDonors.ts [root…]  (default: the raw data folder)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { binDustColumn } from '../../src/layers/milkyWay/field/dustGen/guide/binDustColumn';
import type { GalaxyDonor } from '../../src/layers/milkyWay/field/guideDonor/@types/GalaxyDonor';
import { DONOR_GUIDE } from '../../src/layers/milkyWay/field/guideDonor/data/donorGuide.constants';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';

const OUT = resolve(import.meta.dirname, '../galaxy-renderer/src/data/galaxyDonors.json');
/** Coverage from which a donor cell's dust counts as measured. */
const KNOWN = 0.6;
const seed = JSON.parse(
  readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
) as GalaxyDustSeedEntry[];
const roots = process.argv.length > 2 ? process.argv.slice(2) : [rawDataPath('galaxy-dust.dir')];
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const bytes = (path: string) => new Uint8Array(readFileSync(path));

/** The folder holding one galaxy's measurements in either layout, with its dust coverage. */
function dustOf(dir: string) {
  if (existsSync(join(dir, 'guide.u8'))) {
    const coverage = Float32Array.from(bytes(join(dir, 'coverage.u8')), (byte) => byte / 255);
    return { dir, coverage };
  }
  const derived = join(dir, 'derived');
  if (!existsSync(join(derived, 'column.f32'))) return null;
  const grid = json(join(derived, 'column.json'));
  const map = {
    width: grid.az,
    height: grid.rings,
    rMin: grid.rMin,
    column: new Float32Array(bytes(join(derived, 'column.f32')).buffer),
    coverage: bytes(join(derived, 'coverage.u8')),
  };
  const { coverage } = binDustColumn(map, DONOR_GUIDE.az, DONOR_GUIDE.rings);
  return { dir: derived, coverage };
}

const donors = new Map<string, GalaxyDonor>();
const seen = new Set<string>();
for (const root of roots) {
  const listed = existsSync(join(root, 'index.json'))
    ? (json(join(root, 'index.json')).donors as { id: string; barred: boolean }[])
    : null;
  for (const id of readdirSync(root)) {
    if (seen.has(id) || (listed && !listed.some((one) => one.id === id))) continue;
    const entry = seed.find((one) => one.id === id);
    // A flocculent galaxy has no arm to lend.
    if (entry?.heldOut || entry?.type.includes('flocculent')) continue;
    const dust = dustOf(join(root, id));
    const needed = ['light.json', 'trace.json'];
    if (!dust || !needed.every((name) => existsSync(join(dust.dir, name)))) continue;
    const barred =
      listed?.find((one) => one.id === id)?.barred ?? /barred|\bSB[a-z]/.test(entry?.type ?? '');
    const { curves } = json(join(dust.dir, 'trace.json'));
    if (!curves.some((curve: { kind: string }) => curve.kind === 'arm')) continue;
    seen.add(id);
    const light = json(join(dust.dir, 'light.json'));
    if (light.dustAv === undefined) throw new Error(`${id}: light.json has no dustAv`);
    // Left in the maps, a bright centre is lifted out of the plane and draws as two nuclei.
    if (!light.bulge) throw new Error(`${id}: light.json has no bulge, run splitGalaxyCentres.py`);
    const { dustAv, bulge, bar } = light;
    const measured = dust.coverage.filter((share) => share >= KNOWN).length;
    donors.set(id, {
      id,
      barred,
      coverage: Math.round((measured / dust.coverage.length) * 1e4) / 1e4,
      dustAv,
      bulge: { share: bulge.share, shells: bulge.shells },
      ...(bar && { bar: { share: bar.share, angle: bar.angle, gr: bar.gr } }),
    });
  }
}

const credit =
  'Dust A_V, bulge and bar fitted to: PHANGS-JWST (Lee+2023; Williams+2024), CC BY 4.0; ' +
  'SINGS (Kennicutt+2003), NASA/JPL-Caltech via IRSA; ' +
  'Legacy Surveys DR10 / D. Lang (Perimeter Institute), CC BY 4.0.';
const kept = [...donors.values()];
if (kept.length === 0) throw new Error(`no donor under ${roots.join(', ')}: ${OUT} is kept`);
writeFileSync(OUT, `${JSON.stringify({ credit, donors: kept }, null, 2)}\n`);
for (const { id, coverage, dustAv, barred } of kept) {
  console.log(id, `coverage ${coverage.toFixed(2)} A_V ${dustAv}${barred ? ' barred' : ''}`);
}
console.log(`${kept.length} donors`);
