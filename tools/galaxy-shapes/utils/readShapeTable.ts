import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { rawDataPath } from '../../utils/io/rawDataRegistry';
import type { SHAPE_TABLES } from '../shapeTables.constants';
import { readVizierTsv } from './readVizierTsv';

/** The rows of one fetched table. */
export function readShapeTable(
  name: keyof typeof SHAPE_TABLES,
  table?: string,
): Record<string, string>[] {
  const file = join(rawDataPath('galaxy-shapes.dir'), `${name}.tsv`);
  return readVizierTsv(readFileSync(file, 'utf8'), table);
}
