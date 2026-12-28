import type { GalaxyReadoutName } from './GalaxyReadoutName';
import type { ShapeValueName } from '../../../src/layers/milkyWay/document/@types/ShapeValueName';

/** The rows of `GALAXY_MEASURES`; those with a measured spread are named as `ShapeValueName`. */
export type GalaxyMeasureName =
  | Exclude<ShapeValueName | GalaxyReadoutName, 'globulars.count'>
  | 'disc.youngShare'
  | 'disc.lineShare'
  | 'disc.gr'
  | 'disc.warp.twist'
  | 'bulge.light'
  | 'bulge.flattening'
  | 'bulge.gr'
  | 'bar.light'
  | 'bar.width'
  | 'bar.height'
  | 'bar.angle'
  | 'bar.gr'
  | 'dust.meanAv'
  | 'dust.height'
  | 'dust.rV';
