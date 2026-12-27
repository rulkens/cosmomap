import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import type { GalaxyDustColumnMap } from '../../../@types/galaxyStructure/GalaxyDustColumnMap';

/** A `<name>.f32` with its `<name>.json` grid beside it, or a folder holding `column.f32`. */
export function loadColumnMap(path: string): GalaxyDustColumnMap {
  const file = statSync(path).isDirectory() ? resolve(path, 'column.f32') : path;
  const grid = file.replace(/\.f32$/, '.json');
  if (!file.endsWith('.f32') || !existsSync(grid)) {
    throw new Error(`--ref must be a column map: ${file} needs ${grid} beside it`);
  }
  const { az, rings, rMin, rMax } = JSON.parse(readFileSync(grid, 'utf8')) as GalaxyDustColumnMap;
  const bytes = readFileSync(file);
  const column = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
  if (column.length !== az * rings) throw new Error(`${file}: not ${az}x${rings} floats`);
  const seen = resolve(dirname(file), 'coverage.u8');
  const coverage =
    basename(file) === 'column.f32' && existsSync(seen) ? readFileSync(seen) : undefined;
  return { az, rings, rMin, rMax, column, coverage };
}
