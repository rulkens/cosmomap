import type { GalaxyLegacyParams } from '../../../../src/@types/galaxy/GalaxyLegacyParams';
import type { GalaxySharedParams } from '../../../../src/@types/galaxy/GalaxySharedParams';
import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { shapeGroupOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import { shapeParamOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeParamOf';
import { snapShapeParam } from '../utils/snapShapeParam';
import { drawShapeValues } from './drawShapeValues';

/** `drawShapeValues` as the old generators' knobs, each expressed against the drawn radius. */
export function drawGalaxyShape(
  type: string,
  rng: () => number,
): { shared: Partial<GalaxySharedParams>; legacy: Partial<GalaxyLegacyParams> } {
  const values = drawShapeValues(type, rng);
  const radiusKpc = values.radiusKpc!;
  const bulge: ShapeValueName = shapeGroupOf(type) === 'S0' ? 'bulge.lightShare' : 'bulge.radius';
  const param = (key: string, name: ShapeValueName): number =>
    snapShapeParam(key, shapeParamOf(name, values[name]!, radiusKpc));

  return {
    shared: {
      radius: param('radius', 'radiusKpc'),
      diskScaleLenFrac: param('diskScaleLenFrac', 'disc.scaleLength'),
      diskThickness: param('diskThickness', 'disc.height'),
      bulgeSize: param('bulgeSize', bulge),
      armWinding: param('armWinding', 'arms.pitch'),
      barStrength: param('barStrength', 'bar.length'),
    },
    legacy: { globularCount: param('globularCount', 'globulars.count') },
  };
}
