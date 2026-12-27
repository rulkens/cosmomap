import { FIELD_MODELS } from '../../data/fieldModels.constants';
import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';

/** The field's off edge: every model lets go of what it holds. A second call does nothing. */
export function releaseGalaxyFieldHost(host: GalaxyFieldHost): void {
  for (const row of Object.values(FIELD_MODELS)) row.release(host);
}
