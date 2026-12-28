import type { SplatTargetId } from '../../../../src/layers/milkyWay/splats/@types/SplatTargetId';

/** A row in the render-target table: a field target, or the debug dust view. */
export type FieldRowKey = SplatTargetId | 'dustView';
