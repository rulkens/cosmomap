import { TRAIL_CLOSE_UP_FADE } from '../../../data/bodies/orbitTrailConstants';
import { SCENE_BODIES } from '../../../data/bodies/sceneBodies';
import type { FrameView } from '../../../@types/engine/frame/FrameView';
import type { PassState } from '../../../@types/engine/frame/PassState';
import type { BodyRef } from '../../../@types/engine/selection/BodyRef';
import type { VisibleOrbitTrail } from '../../../@types/rendering/orbitTrailRenderer/VisibleOrbitTrail';
import { distanceMpc } from '../../../utils/math/distanceMpc';
import { fadeBand } from '../../../utils/math/fadeBand';
import { findByIdOrThrow } from '../../../utils/object/findByIdOrThrow';
import { keplerianEllipse } from '../../../utils/orbit/keplerianEllipse';
import { keplerianPositionMpc } from '../../../utils/orbit/keplerianPositionMpc';
import { bodyFootprintRadiusM } from '../../../utils/scene/bodyFootprintRadiusM';
import { isKind } from '../../../utils/selection/isKind';
import { sceneBodyStates } from './sceneBodyStates';

/**
 * The trails `ctx` shows, anchored on this frame's bodies. The trail draw and the trail pick both
 * read it, so what is seen and what is clickable cannot drift apart.
 */
export function visibleOrbitTrails(state: PassState, ctx: FrameView): VisibleOrbitTrail[] {
  // The shared snapshot, never a re-derivation, welds each trail to its body's instant.
  const states = sceneBodyStates(state, ctx);
  const { select, focus } = state.selection;

  const trails: VisibleOrbitTrail[] = [];
  for (const group of state.orbitTrailGroups) {
    const groupFade = group.fade(ctx);
    if (groupFade === 0) continue;
    for (const elements of group.rows) {
      if (
        group.selectedOnly?.includes(elements.id) &&
        !(isKind<BodyRef>(select, 'body') && select.id === elements.id) &&
        !(isKind<BodyRef>(focus, 'body') && focus.id === elements.id)
      ) {
        continue;
      }
      const body = states.get(elements.id)!;
      // `keplerianEllipse` returns FRESH vectors, so the in-place anchoring below cannot alias
      // across orbits. `deriveBodyStates` sets `orbit` for every element row.
      const orbit = body.orbit!;
      const bodyMpc = body.positionMpc;
      const fade =
        groupFade *
        fadeBand(TRAIL_CLOSE_UP_FADE, distanceMpc(ctx.drawCamPos, bodyMpc) / orbit.semiMajorMpc);
      if (fade === 0) continue;
      const { centerOffsetMpc, semiMajorMpc, semiMinorMpc } = keplerianEllipse(orbit);
      // Centre = snapshot position - Kepler position + ellipse offset, so the body sits on its trail.
      const keplerMpc = keplerianPositionMpc(orbit);
      const centerMpc = centerOffsetMpc;
      centerMpc[0] += bodyMpc[0] - keplerMpc[0];
      centerMpc[1] += bodyMpc[1] - keplerMpc[1];
      centerMpc[2] += bodyMpc[2] - keplerMpc[2];
      trails.push({
        centerMpc,
        semiMajorMpc,
        semiMinorMpc,
        eccentricity: orbit.eccentricity,
        meanAnomalyRad: orbit.meanAnomalyRad,
        color: elements.color,
        fade,
        pickId: group.pickIds.get(elements.id)!,
        body: {
          positionMpc: bodyMpc,
          radiusM: bodyFootprintRadiusM(
            findByIdOrThrow(SCENE_BODIES, elements.id, 'visibleOrbitTrails'),
          ),
        },
      });
    }
  }
  return trails;
}
