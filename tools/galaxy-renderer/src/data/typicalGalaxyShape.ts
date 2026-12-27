import type { GalaxySharedParams } from '../../../../src/@types/galaxy/GalaxySharedParams';
import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { shapeGroupOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import { shapeParamOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeParamOf';
import { shapeSpreadOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeSpreadOf';
import { snapShapeParam } from '../utils/snapShapeParam';

/**
 * The median shape of a Hubble type against its median radius. The radius itself is left out:
 * picking a type keeps the galaxy's size.
 */
export function typicalGalaxyShape(type: string): Partial<GalaxySharedParams> {
  const group = shapeGroupOf(type);
  const median = (name: ShapeValueName): number => shapeSpreadOf(group, name).q[8]!;
  const radiusKpc = median('radiusKpc');
  const param = (key: string, name: ShapeValueName): number =>
    snapShapeParam(key, shapeParamOf(name, median(name), radiusKpc));
  const spiral = group === 'Sa' || group === 'Sb' || group === 'Sc';
  return {
    diskScaleLenFrac: param('diskScaleLenFrac', 'disc.scaleLength'),
    diskThickness: param('diskThickness', 'disc.height'),
    ...(group !== 'E' &&
      group !== 'Irr' && {
        bulgeSize: param('bulgeSize', group === 'S0' ? 'bulge.lightShare' : 'bulge.radius'),
      }),
    ...(spiral && { armWinding: param('armWinding', 'arms.pitch') }),
    ...(type.startsWith('SB') && { barStrength: param('barStrength', 'bar.length') }),
  };
}
