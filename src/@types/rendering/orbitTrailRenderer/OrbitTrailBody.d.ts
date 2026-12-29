/**
 * OrbitTrailBody — the body a trail belongs to, which its line stops short of.
 */

import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';

export type OrbitTrailBody = { readonly positionMpc: Readonly<Vec3>; readonly radiusM: number };
