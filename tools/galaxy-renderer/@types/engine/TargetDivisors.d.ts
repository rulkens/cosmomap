import type { SplatTargetId } from '../../../../src/layers/milkyWay/splats/@types/SplatTargetId';

/**
 * The reduced targets' divisors, each its own live slider, keyed like the
 * field's targets so a new `SplatTargetId` fails to compile until it has one.
 */
export type TargetDivisors = Readonly<Record<SplatTargetId | 'aggregate', number>>;
