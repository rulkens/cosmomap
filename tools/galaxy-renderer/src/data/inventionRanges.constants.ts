import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';

/** What a link may ask an invention to be: wide of anything measured, and finite to draw. */
export const INVENTION_RANGES: Readonly<Record<ShapeValueName, readonly [number, number]>> = {
  radiusKpc: [0.1, 1000],
  'disc.scaleLength': [0.01, 1000],
  'disc.height': [0.001, 100],
  'bulge.radius': [0.001, 1000],
  'bulge.lightShare': [0, 1],
  'bar.length': [0.01, 1000],
  'arms.pitch': [1, 80],
  'arms.count': [1, 20],
  'disc.warp.angle': [-45, 45],
  'disc.warp.twist': [-360, 360],
  'disc.youngShare': [0, 100],
  'disc.gr': [-1, 3],
  'dust.meanAv': [0, 10],
  'globulars.count': [0, 100000],
};
