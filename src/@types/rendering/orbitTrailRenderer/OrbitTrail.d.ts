/**
 * OrbitTrail — one orbit to draw as a fading conic: the ellipse plus its colour and alpha.
 */

import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';
import type { OrbitConic } from '../../scene/OrbitConic';
import type { OrbitTrailBody } from './OrbitTrailBody';

export type OrbitTrail = OrbitConic & {
  readonly color: Readonly<Vec3>;
  readonly fade: number;
  /** Null for a point mark, whose trail runs right up to it. */
  readonly body: OrbitTrailBody | null;
};
