// orbitTrail/conic.wesl — which point of a projected orbit a pixel is on, and
// how far from the line: shared by the visual and pick fragments. The ribbon
// hands each fragment a 'd' (eccentric anomaly from the point nearest the eye)
// close to its own, and Newton refines it against the pixel. Forward only: a pixel-to-plane inverse is
// near-singular with the eye in the orbit's plane, and its answer is noise.

import package::bodies::orbitTrail::constants::BODY_GAP_FAR;
import package::bodies::orbitTrail::constants::BODY_GAP_NEAR;
import package::lib::math::sinExactNearZero;
import package::lib::math::TAU;

const NEWTON_STEPS: u32 = 3u;

struct ConicHit {
  // Of the orbit point nearest the pixel on screen, radians from the point nearest the eye.
  fromNearest: f32,
  // Screen distance from the line, px.
  dist: f32,
};

// The orbit 'fromNearest' radians of eccentric anomaly past the point nearest the eye, in either
// basis. f32 error shrinks with 'd' only with '1 - cos d' written as '2 sin^2(d/2)' AND a sine whose
// error shrinks too.
fn orbitPoint(fromNearest: f32, near: vec3<f32>, tangent: vec3<f32>, radial: vec3<f32>) -> vec3<f32> {
  let halfSine = sinExactNearZero(0.5 * fromNearest);
  return near + sinExactNearZero(fromNearest) * tangent - 2.0 * halfSine * halfSine * radial;
}

// 'near', 'tangent', 'radial' give the orbit point's homogeneous pixel (x, y, w); 'nearest' is
// VSOut's. Discards a fragment 'halfWidthPx' or farther from the line, or whose nearest point is
// behind the eye.
fn conicHit(near: vec3<f32>, tangent: vec3<f32>, radial: vec3<f32>, nearest: vec3<f32>, start: f32, fragPx: vec2<f32>, halfWidthPx: f32) -> ConicHit {
  // One ribbon segment there ('d = ratio * sinh u'): the start is never farther off than that.
  let maxStep = nearest.z * length(vec2<f32>(nearest.y, start));
  var fromNearest = start;
  for (var step = 0u; step < NEWTON_STEPS; step++) {
    let onOrbit = orbitPoint(fromNearest, near, tangent, radial);
    let onOrbitSlope = cos(fromNearest) * tangent - sinExactNearZero(fromNearest) * radial;
    let linePx = onOrbit.xy / onOrbit.z;
    let linePxSlope = (onOrbitSlope.xy - linePx * onOrbitSlope.z) / onOrbit.z;
    let along = normalize(linePxSlope);
    // Homogeneous residual, not px: it is linear in E along a straight 3D line, so perspective
    // costs no steps on a stretch running from near the eye into a sharp turn. The floor holds
    // past the line's vanishing point, where its slope along the line changes sign.
    let residual = onOrbit.xy - fragPx * onOrbit.z;
    let residualSlope = onOrbitSlope.xy - fragPx * onOrbitSlope.z;
    fromNearest -= clamp(dot(residual, along) / max(dot(residualSlope, along), 0.02 * onOrbit.z * length(linePxSlope)), -maxStep, maxStep);
  }

  let found = orbitPoint(fromNearest, near, tangent, radial);
  let dist = length(fragPx - found.xy / found.z);
  // Keep-form: NaN compares false, so it discards.
  if (!(found.z > 0.0 && dist < halfWidthPx)) {
    discard;
  }
  return ConicHit(fromNearest, dist);
}

// Mean anomaly by which the point at 'eccentricAnomaly' trails the body, in [0, TAU).
// Forward Kepler M = E - e*sin(E): closed-form, no GPU root-find.
fn anomalyBehindBody(eccentricAnomaly: f32, eccentricity: f32, bodyMeanAnomaly: f32) -> f32 {
  let raw = bodyMeanAnomaly - (eccentricAnomaly - eccentricity * sin(eccentricAnomaly));
  return raw - TAU * floor(raw / TAU);
}

// Visibility of a trail fragment past the trail's own body. WHERE is judged in screen px, so a line
// heading at the camera cannot cross the disc either: 'gapPx' is the body's centre (xy), the radius
// hidden (z) and the radius whole (w). WHICH STRETCH is by 'behindBody', from 'anomalyBehindBody'.
fn bodyGap(fragPx: vec2<f32>, gapPx: vec4<f32>, behindBody: f32) -> f32 {
  // No gap; smoothstep with equal edges is undefined.
  if (gapPx.w <= 0.0) {
    return 1.0;
  }
  let gap = smoothstep(gapPx.z, gapPx.w, distance(fragPx, gapPx.xy));
  // Either way round the orbit: just ahead of the body is as near as just behind it.
  let fromBody = min(behindBody, TAU - behindBody);
  return mix(gap, 1.0, smoothstep(BODY_GAP_NEAR, BODY_GAP_FAR, fromBody));
}
