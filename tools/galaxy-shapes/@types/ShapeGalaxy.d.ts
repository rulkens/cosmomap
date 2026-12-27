import type { ShapeGroup } from '../../../src/layers/milkyWay/document/@types/ShapeGroup';
import type { ShapeValueName } from '../../../src/layers/milkyWay/document/@types/ShapeValueName';

/** One S4G galaxy on its way into the distributions. */
export type ShapeGalaxy = {
  readonly group: ShapeGroup;
  /** The mid-infrared classification, where the features table has the galaxy. */
  classification?: string;
  /** Full extent, arcsec and kpc. */
  readonly extent: number;
  readonly kpc: number;
  /** Outline ellipticity and position angle, degrees; the decomposition's where it has one. */
  ellipticity: number;
  pa: number;
  /** Each in its value name's real unit. */
  readonly values: Partial<Record<ShapeValueName, number>>;
};
