import type { ShapeValueName } from '../../../src/layers/milkyWay/document/@types/ShapeValueName';

/** One number a name, in `SHAPE_DISTRIBUTIONS`' units. */
export type GalaxyDraw = Partial<Record<ShapeValueName, number>>;
