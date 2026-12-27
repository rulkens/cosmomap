/**
 * trailCentres — the bodies a sampled trail can be drawn around: every heliocentric orbit row
 * whose body has a `massKg`, reaching `TRAIL_REACH_HILL_RADII` Hill radii.
 * Derived, so a new body joins by having a mass.
 */

import { APP_BODY_REGISTRY } from '../../compositions/appBodies';
import { SCALE_UNITS } from '../scaleUnits';
import { hillRadiusKm } from '../../utils/orbit/hillRadiusKm';
import type { TrailCentre } from '../../@types/rendering/sampledTrailRenderer/TrailCentre';

/**
 * How many Hill radii around a planet a trail is drawn in that planet's frame. Not 1: a temporarily
 * captured asteroid can stay bound past the Hill radius (2026 QQ8 did, to 1.58 million km against
 * Earth's 1.5).
 */
const TRAIL_REACH_HILL_RADII = 1.5;

export const TRAIL_CENTRES: readonly TrailCentre[] = APP_BODY_REGISTRY.flatMap(
  ({ body, position }) => {
    const massKg = 'massKg' in body ? body.massKg : undefined;
    if (position.kind !== 'orbit' || massKg === undefined) return [];
    const { id, focusId, semiMajorMpc } = position.elements;
    if (focusId !== 'sun') return [];
    const semiMajorKm = semiMajorMpc / SCALE_UNITS.KM_TO_MPC;
    return [{ id, reachKm: TRAIL_REACH_HILL_RADII * hillRadiusKm(semiMajorKm, massKg) }];
  },
);
