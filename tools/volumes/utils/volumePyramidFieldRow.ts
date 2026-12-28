import { existsSync } from 'node:fs';
import type { VolumePyramidFieldRow } from '../../@types/volumes/VolumePyramidFieldRow';
import { VOLUME_PYRAMID_FIELDS } from '../data/volumePyramidFields';
import { nebulaFieldRow } from '../../nebulae/utils/nebulaFieldRow';

/** The row for a builder's CLI argument: a table field, or a nebula that has a recipe folder. An
 *  unknown one throws the usage line, built from the table's own keys. */
export function volumePyramidFieldRow(
  script: string,
  field: string | undefined,
): VolumePyramidFieldRow {
  if (field !== undefined) {
    if (Object.hasOwn(VOLUME_PYRAMID_FIELDS, field)) return VOLUME_PYRAMID_FIELDS[field]!;
    if (existsSync(`data/nebulae/${field}/recipe.json`)) return nebulaFieldRow(field);
  }
  throw new Error(
    `usage: tsx tools/volumes/${script}.ts ${Object.keys(VOLUME_PYRAMID_FIELDS).join('|')}|<nebula id>`,
  );
}
