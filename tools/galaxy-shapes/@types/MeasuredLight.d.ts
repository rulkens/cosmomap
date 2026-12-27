import type { ShapeGroup } from '../../../src/layers/milkyWay/document/@types/ShapeGroup';

/** One spiral's disc light; null where its document holds a stand-in. */
export type MeasuredLight = {
  readonly group: ShapeGroup;
  readonly youngShare: number;
  readonly gr: number | null;
  readonly meanAv: number | null;
};
