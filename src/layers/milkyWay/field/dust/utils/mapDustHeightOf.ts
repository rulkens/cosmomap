import type { MapDustNumbers } from '../../mapModel/@types/MapDustNumbers';
import { unitsOfKpc } from '../../../../../utils/galaxy/unitsOfKpc';

/** The dust layer's sech^2 height in model units, of the standard deviation `dust.height` states. */
export function mapDustHeightOf({
  height,
  radiusKpc,
}: Pick<MapDustNumbers, 'height' | 'radiusKpc'>): number {
  return (height * unitsOfKpc(radiusKpc) * Math.sqrt(12)) / Math.PI;
}
