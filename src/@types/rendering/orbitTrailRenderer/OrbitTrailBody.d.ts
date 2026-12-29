import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';

/** The body a trail belongs to, which its line stops short of. */
export type OrbitTrailBody = { readonly positionMpc: Readonly<Vec3>; readonly radiusM: number };
