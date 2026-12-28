import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import type { MapDustInputs } from '../@types/MapDustInputs';

export function mapDustInputsOf({
  maps,
  seed,
  radiusKpc,
}: Pick<Galaxy, 'maps' | 'seed' | 'radiusKpc'>): MapDustInputs {
  return { dust: maps.dust, seed, radiusKpc };
}
