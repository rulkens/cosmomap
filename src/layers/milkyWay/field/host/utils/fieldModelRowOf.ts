import { FIELD_MODEL_ROW } from '../../data/fieldModelRow.constants';
import type { FieldModelRow } from '../@types/FieldModelRow';
import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';
import type { GalaxyHostTuning } from '../@types/GalaxyHostTuning';

/**
 * The row that draws a tuning. The one place the union narrows: a row takes only its own model's
 * tuning, so hand it only the tuning it was picked for.
 */
export function fieldModelRowOf(
  { map }: Pick<GalaxyFieldHost, 'map'>,
  { model }: Pick<GalaxyHostTuning, 'model'>,
): FieldModelRow {
  return (model === 'map' ? map!.row : FIELD_MODEL_ROW) as FieldModelRow;
}
