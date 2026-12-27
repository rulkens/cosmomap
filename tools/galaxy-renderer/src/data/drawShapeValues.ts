import type { GalaxyDraw } from '../../../../src/layers/milkyWay/document/@types/GalaxyDraw';
import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { SHAPE_CORRELATIONS } from '../../../../src/layers/milkyWay/document/data/shapeCorrelations.constants';
import { shapeGroupOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import { shapeSpreadOf } from '../../../../src/layers/milkyWay/document/utils/shape/shapeSpreadOf';
import { gaussian } from '../../../utils/random/gaussian';
import { quantileValue } from '../utils/quantileValue';
import { standardNormalCdf } from '../utils/standardNormalCdf';

/**
 * A plausible set of real sizes and disc light for a Hubble type, drawn from the measured spreads
 * with their rank correlations (a Gaussian copula). Always the same number of rng calls. An S0
 * states its bulge as a share of the light, the others as a radius; only spirals draw their light.
 */
export function drawShapeValues(type: string, rng: () => number): GalaxyDraw {
  const group = shapeGroupOf(type);
  const linked = (from: number, pair: string): number => {
    const rho = SHAPE_CORRELATIONS[group][pair] ?? 0;
    // The Gaussian correlation whose rank correlation is `rho`.
    const r = 2 * Math.sin((Math.PI * rho) / 6);
    return r * from + Math.sqrt(1 - r * r) * gaussian(rng);
  };
  const real = (name: ShapeValueName, z: number): number =>
    quantileValue(shapeSpreadOf(group, name).q, standardNormalCdf(z));

  const size = gaussian(rng);
  const radiusKpc = real('radiusKpc', size);
  const scale = linked(size, 'radiusKpc:disc.scaleLength');
  const bulge = linked(size, 'radiusKpc:bulge.radius');
  const bulgeName: ShapeValueName = group === 'S0' ? 'bulge.lightShare' : 'bulge.radius';

  const values: GalaxyDraw = {
    radiusKpc,
    'disc.scaleLength': real('disc.scaleLength', scale),
    'disc.height': real('disc.height', linked(scale, 'disc.scaleLength:disc.height')),
    [bulgeName]: real(bulgeName, bulge),
    'arms.pitch': real('arms.pitch', linked(bulge, 'bulge.radius:arms.pitch')),
    'bar.length': real('bar.length', linked(size, 'radiusKpc:bar.length')),
    'globulars.count': real('globulars.count', gaussian(rng)),
  };
  // Drawn last, so a seed's sizes are what they were before these were drawn.
  const young = gaussian(rng);
  const colour = linked(young, 'disc.youngShare:disc.gr');
  const [dust, warp, twist] = [gaussian(rng), gaussian(rng), gaussian(rng)];
  const spiral = group === 'Sa' || group === 'Sb' || group === 'Sc';
  return {
    ...values,
    ...(spiral && {
      'disc.youngShare': real('disc.youngShare', young),
      'disc.gr': real('disc.gr', colour),
      'dust.meanAv': real('dust.meanAv', dust),
    }),
    ...((spiral || group === 'S0') && {
      'disc.warp.angle': real('disc.warp.angle', warp),
      'disc.warp.twist': real('disc.warp.twist', twist),
    }),
  };
}
