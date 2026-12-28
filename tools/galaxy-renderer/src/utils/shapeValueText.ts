import type { GalaxyParams } from '../../../../src/@types/galaxy/GalaxyParams';
import { SHAPE_UNITS } from '../../../../src/layers/milkyWay/document/data/shapeUnits.constants';
import { shapeRealOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeRealOf';
import { shapeRealText } from './shapeRealText';
import { shapeValueNameOf } from './shapeValueNameOf';

/** Params that are bare multipliers, so their real quantity belongs beside them. */
const MULTIPLIERS: ReadonlySet<string> = new Set([
  'radius',
  'diskThickness',
  'bulgeSize',
  'barStrength',
  'armWinding',
]);

/** A slider's value text, with the real quantity after it where the number alone says little. */
export function shapeValueText(
  key: string,
  value: number,
  bare: string,
  galaxy: GalaxyParams,
): string {
  if (!MULTIPLIERS.has(key)) return bare;
  const name = shapeValueNameOf(key, galaxy.type)!;
  const radiusKpc = (galaxy.shared.radius || 1) * SHAPE_UNITS.kpcPerRadius;
  return `${bare} · ${shapeRealText(name, shapeRealOf(name, value, radiusKpc))}`;
}
