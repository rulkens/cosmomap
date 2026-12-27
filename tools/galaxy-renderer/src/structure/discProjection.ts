import type { DiscProjection } from '../../../../src/@types/galaxy/edit/DiscProjection';
import type { GalaxyDescription } from '../../../../src/@types/galaxy/GalaxyDescription';
import { nearestAngle } from '../../../../src/utils/math/nearestAngle';
import type { ViewFrame } from '../../@types/structure/ViewFrame';
import { discPointAt } from './discPointAt';
import { projectDiscPoint } from './projectDiscPoint';

/** The warped disc as the camera sees it. */
export function discProjection(
  geometry: GalaxyDescription,
  { viewProj, width, height }: ViewFrame,
): DiscProjection {
  return {
    wrap: null,
    toScreen: (angle, radius) =>
      projectDiscPoint(
        [radius * Math.cos(angle), radius * Math.sin(angle)],
        geometry,
        viewProj,
        width,
        height,
      ),
    fromScreen: (x, y, near) => {
      const at = discPointAt([x, y], geometry, viewProj, width, height, [
        near.radius * Math.cos(near.angle),
        near.radius * Math.sin(near.angle),
      ]);
      return (
        at && {
          angle: nearestAngle(Math.atan2(at[1], at[0]), near.angle),
          radius: Math.hypot(at[0], at[1]),
        }
      );
    },
  };
}
