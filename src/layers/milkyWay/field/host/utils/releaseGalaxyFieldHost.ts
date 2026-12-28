import { FIELD_MODEL_ROW } from '../../data/fieldModelRow.constants';
import type { GalaxyFieldHost } from '../@types/GalaxyFieldHost';

/** The field's off edge: every model lets go of what it holds. A second call does nothing. */
export function releaseGalaxyFieldHost(host: GalaxyFieldHost): void {
  FIELD_MODEL_ROW.release(host);
  host.map?.row.release(host);
}
