import type { ShapeValueName } from './ShapeValueName';

/** One number a name, in `SHAPE_DISTRIBUTIONS`' units. */
export type GalaxyDraw = Partial<Record<ShapeValueName, number>>;
