/**
 * writeGalaxyMagnitudes — what each seeded galaxy's one distance makes of it: its total light as
 * `<id>/measured/magnitude.json` (Milky Way = 1) and, from an angular radius, `extent.json`. A
 * trace's frame follows the radius. A galaxy without an entry keeps its type's light.
 * Usage: npx tsx tools/galaxy-dust/writeGalaxyMagnitudes.ts [galaxyDustDir]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyMagnitudeSeedEntry } from './@types/GalaxyMagnitudeSeedEntry';
import type { GalaxyMeasurements } from './@types/GalaxyMeasurements';
import { keptExtent } from './utils/keptExtent';
import { luminosityOfMagnitude } from './utils/luminosityOfMagnitude';
import { writeMeasurements } from './utils/writeMeasurements';

/** A typical spiral's g-r, where no picture measured one. */
const TYPICAL_GR = 0.6;

const [dustDir = rawDataPath('galaxy-dust.dir')] = process.argv.slice(2);
const seed = JSON.parse(
  readFileSync(rawDataPath('galaxy-magnitudes.seed'), 'utf8'),
) as GalaxyMagnitudeSeedEntry[];

for (const entry of seed) {
  const measured = join(dustDir, entry.id, 'measured');
  if (!existsSync(measured)) continue;
  const read = (file: string): GalaxyMeasurements => {
    const path = join(measured, `${file}.json`);
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as GalaxyMeasurements) : {};
  };
  const gr = read('photoLight')['disc.gr']?.value as number | undefined;
  const value = Number(luminosityOfMagnitude(entry, gr ?? TYPICAL_GR).toPrecision(4));
  const from = `${entry.band} ${entry.magnitude} at ${entry.distanceMpc} Mpc; ${entry.from}`;
  writeMeasurements(dustDir, entry.id, 'magnitude', {
    luminosity: { value, source: { kind: 'published', from } },
  });
  if (entry.radiusArcsec !== undefined) {
    const kpc = (entry.radiusArcsec / 206264.8) * entry.distanceMpc * 1000;
    const source = `${entry.radiusArcsec} arcsec of its picture at ${entry.distanceMpc} Mpc`;
    const before = read('extent').radiusKpc;
    const radius = keptExtent(
      {
        value: Number(kpc.toPrecision(4)),
        unit: 'kpc',
        source: { kind: 'measured', from: source },
      },
      before,
    );
    const { arms } = read('trace');
    if (before && arms?.source.frameRadiusKpc) {
      const frameRadiusKpc = Number(
        (
          (arms.source.frameRadiusKpc * (radius.value as number)) /
          (before.value as number)
        ).toPrecision(6),
      );
      writeMeasurements(dustDir, entry.id, 'trace', {
        arms: { ...arms, source: { ...arms.source, frameRadiusKpc } },
      });
    }
    writeMeasurements(dustDir, entry.id, 'extent', { radiusKpc: radius });
  }
  console.log(entry.id, value);
}
