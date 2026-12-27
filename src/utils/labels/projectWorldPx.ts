import type { OutputProjection } from '../../@types/rendering/OutputProjection';
import type { ProjectedLabel } from '../../@types/rendering/ProjectedLabel';
import type { Vec2 } from '../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../packages/shared/src/@types/math/Vec3';
import { projectLabel } from './projectLabel';

/** Where an absolute Mpc position lands on the output image, px; null when it does not. */
export function projectWorldPx(world: Readonly<Vec3>, p: OutputProjection): Vec2 | null {
  const m = p.viewFromWorld;
  const [x, y, z] = [0, 1, 2].map((k) => world[k]! - p.camHi[k]! - p.camLo[k]!) as Vec3;
  const view: Vec3 = [
    m[0] * x + m[3] * y + m[6] * z,
    m[1] * x + m[4] * y + m[7] * z,
    m[2] * x + m[5] * y + m[8] * z,
  ];
  const out: ProjectedLabel = { px: [0, 0], pxPerRad: 0, up: [0, 0], visible: false };
  projectLabel(view, p, out);
  return out.visible ? out.px : null;
}
