import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import { storeGalaxyMaps } from './storeGalaxyMaps';

/** Writes `<dustDir>/<id>/measured/<file>.json`. */
export function writeMeasurements(
  dustDir: string,
  id: string,
  file: string,
  measurements: GalaxyMeasurements,
): void {
  const folder = join(dustDir, id, 'measured');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, `${file}.json`), `${JSON.stringify(measurements, storeGalaxyMaps)}\n`);
}
