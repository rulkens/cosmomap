import type { GalaxyDisc } from '../../../../@types/galaxy/GalaxyDisc';
import type { LightMapUniformValues } from '../../../lightGuide/@types/LightMapUniformValues';
import { LIGHT_MAP_REACH } from '../../../lightGuide/data/lightMap.constants';
import { LINE_COLOR, LINE_SHARE } from '../../../lightGuide/data/lineLight.constants';
import { YOUNG_GR } from '../../../lightGuide/data/unmeasuredColour.constants';
import { starColourOf } from '../../../lightGuide/utils/starColourOf';
import { DISC_FLARE_FLOOR } from '../../../mixture/data/discFlareFloor.constants';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import { REFERENCE_SPHEROID } from '../../data/referenceSpheroid.constants';
import { referenceBulgeSigma } from './referenceBulgeSigma';
import { mapWarpSlope } from './mapWarpSlope';
import { unitTintOf } from './unitTintOf';

/** Shares of the central old light lifted into the bulge's body and its faint tail, and their
 * heights in flattened reference bulge sigmas. */
const LIFT_SHARE = 0.6;
const TAIL_SHARE = 0.18;
const LIFT_BODY = 1;
const LIFT_TAIL = 3.5;
/** The furthest the lift reaches, in the disc's radius. */
const LIFT_REACH = 0.35;
/** The tallest the body and the tail grow, in the lift's radius: taller stands up as a column. */
const BODY_ASPECT = 0.2;
const TAIL_ASPECT = 0.35;
/** The young layer's sigma, in the old disc's. */
const YOUNG_HEIGHT = 0.4;

/** How the light layer lifts and tints a disc's map. */
export function mapLightUniformsOf(disc: GalaxyDisc, radiusKpc: number): LightMapUniformValues {
  const outerRadius = unitsOfKpc(radiusKpc);
  const reference = REFERENCE_SPHEROID.radius * outerRadius;
  const liftRadius = Math.min(2 * reference, LIFT_REACH * outerRadius);
  const bulgeHeight = referenceBulgeSigma(outerRadius) * REFERENCE_SPHEROID.flattening;
  const mapRadius = outerRadius * LIGHT_MAP_REACH;
  return {
    outerRadius,
    mapRadius,
    heightOld: disc.height * outerRadius,
    heightYoung: disc.height * outerRadius * YOUNG_HEIGHT,
    discFlareRadius: reference,
    flareFloor: DISC_FLARE_FLOOR,
    liftShare: LIFT_SHARE,
    liftRadius,
    liftHeight: Math.min(LIFT_BODY * bulgeHeight, BODY_ASPECT * liftRadius),
    tailShare: TAIL_SHARE,
    tailHeight: Math.min(LIFT_TAIL * bulgeHeight, TAIL_ASPECT * liftRadius),
    // `warpHeight` rises to 0.4 of the strength at the outer radius.
    warpStrength: disc.warp.height / 0.4,
    warpTwist: disc.warp.twist,
    warpStartRadius: disc.warp.start * outerRadius,
    warpSlope: mapWarpSlope(disc.warp, outerRadius, mapRadius),
    youngTint: unitTintOf(starColourOf(YOUNG_GR)),
    lineTint: unitTintOf(LINE_COLOR),
    lineStrength: disc.lineShare / LINE_SHARE,
  };
}
