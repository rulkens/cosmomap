import type { CameraPose } from '../../../@types/camera/pose/CameraPose';
import { deriveBodyStates } from '../../../services/engine/frame/deriveBodyStates';
import { orbitAnglesLookingAlong } from '../../../utils/camera/orbitPose/orbitAnglesLookingAlong';
import { ORIENTATION_FRAMES } from '../../../data/orientation/orientationFrames';
import { SCENE_EARTH } from '../../../data/bodies/sceneEarth';
import { outerBoundRadiusM } from '../../../utils/occlusion/outerBoundRadiusM';
import { SCALE_UNITS } from '../../../data/scaleUnits';

const EARTH_RADIUS_MPC = outerBoundRadiusM(SCENE_EARTH.surface) * SCALE_UNITS.M_TO_MPC;

// Lift out of the ecliptic. Aiming straight along the sunward direction puts
// the eye IN the plane every planetary orbit lies in, so the orbits collapse to
// edge-on lines for the whole first half of the pull-back. 30° reads them as
// ellipses without tilting far enough to lose the sunlit face.
const ELEVATION_RAD = (30 * Math.PI) / 180;

/** The opening pose of the Earth pull-back clips: three Earth radii out, over the sunlit side. */
export function earthDaysideStart(simDays: number): CameraPose {
  const earth = deriveBodyStates(simDays).get(SCENE_EARTH.id)!.positionMpc;

  // The Sun sits at the render origin (see bodyHomePose), so `earth` itself
  // IS the sun→Earth direction once normalised — aiming along it looks at Earth's day side.
  const sMag = Math.hypot(earth[0], earth[1], earth[2]);

  // Encoded under the ecliptic basis — the default orientation, and the frame
  // earthFlyout's own literal yaw/pitch are tuned against. A clip factory only
  // ever sees `simDays`, never the live frame, so (like earthFlyout) this pose
  // is exactly sunlit under the default orientation only — an existing
  // limitation of the `(simDays) => Clip` factory shape, not a new one.
  const { yaw, pitch } = orbitAnglesLookingAlong(
    [earth[0] / sMag, earth[1] / sMag, earth[2] / sMag],
    ORIENTATION_FRAMES.ecliptic,
  );

  return {
    target: [earth[0], earth[1], earth[2]],
    distance: EARTH_RADIUS_MPC * 3,
    yaw,
    pitch: pitch + ELEVATION_RAD,
  };
}
