/**
 * measureGalaxyShapes — every measured galaxy's published or typical shape and size into
 * `<galaxy-dust>/<id>/measured/shape.json`, in real units, each with its source: a publication,
 * else its type's median at its size. The assembler lets a measurement from the maps beat these.
 * Usage: npx tsx tools/galaxy-shapes/measureGalaxyShapes.ts [galaxy-dust dir]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyCurve } from '../../src/@types/galaxy/GalaxyCurve';
import type { ShapeValueName } from '../../src/layers/milkyWay/document/@types/ShapeValueName';
import { typicalGalaxyShape } from '../galaxy-renderer/src/data/typicalGalaxyShape';
import { shapeGroupOf } from '../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import { shapeRealOf } from '../../src/layers/milkyWay/document/utils/shape/shapeRealOf';
import { shapeSpreadOf } from '../../src/layers/milkyWay/document/utils/shape/shapeSpreadOf';
import type { GalaxyDustSeedEntry } from '../galaxy-dust/@types/GalaxyDustSeedEntry';
import type { GalaxyMagnitudeSeedEntry } from '../galaxy-dust/@types/GalaxyMagnitudeSeedEntry';
import type { GalaxyMeasurement } from '../galaxy-dust/@types/GalaxyMeasurement';
import type { GalaxyMeasurements } from '../galaxy-dust/@types/GalaxyMeasurements';
import { measuredGalaxyIds } from '../galaxy-dust/utils/measuredGalaxyIds';
import { writeMeasurements } from '../galaxy-dust/utils/writeMeasurements';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { ShapePaper } from './@types/ShapePaper';
import { armPitchOf } from './utils/armPitchOf';
import { galaxyKey } from './utils/galaxyKey';
import { hubbleTypeOf } from './utils/hubbleTypeOf';
import { withBarClass } from './utils/withBarClass';
import { readS4gGalaxies } from './utils/readS4gGalaxies';
import { readShapeTable } from './utils/readShapeTable';
import { readJson } from './utils/readJson';

/** A published scale length under this share of the radius fitted a core, not the disc. */
const SHORTEST_SCALE = 0.038;
/** Galaxies S4G lacks, from their own papers. */
const OTHER_PAPERS: Readonly<Record<string, ShapePaper>> = {
  m31: { scaleKpc: 5.3, bulgeReffKpc: 1.0, source: 'published: Courteau+2011, ApJ 739, 20' },
};
const root = process.argv[2] ?? rawDataPath('galaxy-dust.dir');
const s4g = readS4gGalaxies();
const famous = readJson(rawDataPath('famous.seed')) as {
  id: string;
  names: string[];
  type: string;
  distanceMpc?: number;
}[];
const seed = readJson(rawDataPath('galaxy-dust.seed')) as GalaxyDustSeedEntry[];
const magnitudes = readJson(rawDataPath('galaxy-magnitudes.seed')) as GalaxyMagnitudeSeedEntry[];
const clusters = new Map(
  readShapeTable('globulars', 'J_ApJ_772_82_table1').map((row) => [galaxyKey(row.Name!), row]),
);

const ids = measuredGalaxyIds(root);
for (const id of ids) {
  const read = (file: string): GalaxyMeasurements => {
    const path = join(root, id, 'measured', `${file}.json`);
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as GalaxyMeasurements) : {};
  };
  const milkyWay = id === 'milky-way';
  const listed = famous.find((entry) => entry.id === id);
  const names = [id, ...(listed?.names ?? [])].map(galaxyKey);
  const published = names.map((name) => s4g.get(name)).find(Boolean);
  const paper = OTHER_PAPERS[id];
  const seeded = seed.find((entry) => entry.id === (milkyWay ? 'owner-milky-way' : id));
  const stated = seeded?.hubbleType ?? (listed && hubbleTypeOf(listed.type));
  const type = stated && withBarClass(stated, published?.classification);
  if (!type) {
    console.log(id, 'skipped: no type in the seeds');
    continue;
  }
  const group = shapeGroupOf(type);
  const typical = typicalGalaxyShape(type);
  const median = `median of S4G ${group} galaxies`;
  const values: Partial<Record<ShapeValueName | 'hubbleType', GalaxyMeasurement>> = {};
  const put = (
    name: keyof typeof values,
    value: number | string,
    kind: GalaxyMeasurement['source']['kind'],
    from: string,
    unit?: GalaxyMeasurement['unit'],
  ): void => {
    values[name] = {
      value: typeof value === 'number' ? Number(value.toPrecision(3)) : value,
      ...(unit && { unit }),
      source: { kind, from },
    };
  };

  put(
    'hubbleType',
    type,
    'published',
    type !== stated
      ? 'S4G bar class (Buta+2015)'
      : seeded?.hubbleType
        ? 'galaxy_dust seed'
        : 'famous catalogue',
  );

  // S4G's kiloparsecs are at its own distance: the angles are theirs, the distance ours.
  const theirs = published && (published.kpc / published.extent) * (648 / Math.PI);
  const distance = magnitudes.find((entry) => entry.id === id) ?? seeded ?? listed;
  const ours = theirs ? (distance?.distanceMpc ?? theirs) / theirs : 1;
  const extent = read('extent').radiusKpc?.value as number | undefined;
  const kpc =
    extent ?? (published ? published.kpc * ours : shapeSpreadOf(group, 'radiusKpc').q[8]!);
  // `extent.json` holds a measured radius; this file only stands in where there is none.
  if (extent === undefined && published) {
    put('radiusKpc', kpc, 'published', 'S4G 3.6 um radius x 1.18', 'kpc');
  } else if (extent === undefined) put('radiusKpc', kpc, 'typical', median, 'kpc');

  /** The type's median ratio at this galaxy's size. */
  const scaled = (name: ShapeValueName, param: number): number => shapeRealOf(name, param, kpc);

  if (milkyWay) {
    put('disc.scaleLength', 2.605, 'published', 'Freudenreich 1998', 'kpc');
    put('disc.height', 0.314, 'published', 'Freudenreich 1998', 'kpc');
    writeMeasurements(root, id, 'shape', values);
    continue;
  }

  const inKpc = (value: number | undefined): number | undefined =>
    value === undefined ? undefined : value * ours;
  const fit = inKpc(published?.values['disc.scaleLength']);
  if (paper) put('disc.scaleLength', paper.scaleKpc, 'published', paper.source, 'kpc');
  else if (fit !== undefined && fit >= SHORTEST_SCALE * kpc)
    put('disc.scaleLength', fit, 'published', 'S4G decomposition (Salo+2015)', 'kpc');
  else
    put(
      'disc.scaleLength',
      scaled('disc.scaleLength', typical.diskScaleLenFrac!),
      'typical',
      median,
      'kpc',
    );

  const height = inKpc(published?.values['disc.height']);
  if (height) put('disc.height', height, 'published', 'S4G edge-on fit (Salo+2015)', 'kpc');
  else put('disc.height', scaled('disc.height', typical.diskThickness!), 'typical', median, 'kpc');

  const bulgeName = group === 'S0' ? 'bulge.lightShare' : 'bulge.radius';
  const bulgeUnit = group === 'S0' ? 'share' : 'kpc';
  const catalogued = published?.values[bulgeName];
  const bulge = bulgeUnit === 'kpc' ? inKpc(catalogued) : catalogued;
  if (paper) put('bulge.radius', paper.bulgeReffKpc, 'published', paper.source, 'kpc');
  else if (bulge !== undefined)
    put(bulgeName, bulge, 'published', 'S4G decomposition (Salo+2015)', bulgeUnit);
  else if (typical.bulgeSize !== undefined)
    put(bulgeName, scaled(bulgeName, typical.bulgeSize), 'typical', median, bulgeUnit);

  const barred = inKpc(published?.values['bar.length']);
  if (barred !== undefined) {
    put('bar.length', barred, 'published', 'S4G bar (Herrera-Endoqui+2015)', 'kpc');
  } else if (typical.barStrength !== undefined) {
    put('bar.length', scaled('bar.length', typical.barStrength), 'typical', median, 'kpc');
  }

  const traced = (read('trace').arms?.value ?? []) as readonly GalaxyCurve[];
  const curves = traced.filter((curve) => curve.kind === 'arm');
  // One traced arm is an unfinished trace, not a one-armed galaxy.
  if (curves.length > 1)
    put('arms.count', Math.min(8, curves.length), 'measured', 'the traced arms');
  else put('arms.count', 2, 'typical', 'the commonest count (Hart+2016)');
  const pitch = published?.values['arms.pitch'];
  const fitted = armPitchOf(curves);
  if (pitch !== undefined)
    put('arms.pitch', pitch, 'published', 'S4G pitch angle (Diaz-Garcia+2019)', 'degrees');
  else if (fitted !== null)
    put('arms.pitch', fitted, 'measured', 'log spirals through the traced arms', 'degrees');
  else if (typical.armWinding !== undefined)
    put('arms.pitch', scaled('arms.pitch', typical.armWinding), 'typical', median, 'degrees');

  const counted = names.map((name) => clusters.get(name)).find((row) => row?.Ngc);
  if (counted) put('globulars.count', Number(counted.Ngc), 'published', 'Harris+2013');
  else
    put(
      'globulars.count',
      Math.round(shapeSpreadOf(group, 'globulars.count').q[8]!),
      'typical',
      median,
    );
  writeMeasurements(root, id, 'shape', values);
}
console.log(ids.length, 'galaxies');
