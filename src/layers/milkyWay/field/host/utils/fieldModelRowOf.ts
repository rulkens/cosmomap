import { FIELD_MODELS } from '../../data/fieldModels.constants';
import type { FieldModelRow } from '../@types/FieldModelRow';
import type { GalaxyHostTuning } from '../@types/GalaxyHostTuning';

/**
 * The row that draws a tuning. The one place the union narrows: a row takes only its own model's
 * tuning, so hand it only the tuning it was picked for.
 */
export function fieldModelRowOf({ model }: Pick<GalaxyHostTuning, 'model'>): FieldModelRow {
  return (model === 'map' ? FIELD_MODELS.map : FIELD_MODELS.field) as FieldModelRow;
}
