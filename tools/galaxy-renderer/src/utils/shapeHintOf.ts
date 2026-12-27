import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import type { ShapeHint } from '../../@types/data/ShapeHint';
import { SHAPE_UNITS } from '../../../../src/layers/milkyWay/document/data/shapeUnits.constants';
import { shapeGroupOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import { shapeRealOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeRealOf';
import { shapeHintOfReal } from './shapeHintOfReal';
import { shapeValueNameOf } from './shapeValueNameOf';

/** The curve and words for one slider of the current galaxy; null where nothing was measured. */
export function shapeHintOf(
  key: string,
  value: number,
  range: { readonly min: number; readonly max: number },
  galaxy: GalaxyParams,
): ShapeHint | null {
  const name = shapeValueNameOf(key, galaxy.type);
  if (!name) return null;
  const radiusKpc = (galaxy.shared.radius || 1) * SHAPE_UNITS.kpcPerRadius;
  return shapeHintOfReal(shapeGroupOf(galaxy.type), name, value, range, (param) =>
    shapeRealOf(name, param, radiusKpc),
  );
}
