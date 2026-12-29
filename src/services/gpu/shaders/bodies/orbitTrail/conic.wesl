// orbitTrail/conic.wesl — which point of a projected orbit a pixel is on, and
// how far from the line: shared by the visual and pick fragments. The ribbon
// hands each fragment an eccentric anomaly E close to its own, and Newton
// refines it against the pixel. Forward only: a pixel-to-plane inverse is
// near-singular with the eye in the orbit's plane, and its answer is noise.

import package::bodies::orbitTrail::constants::BODY_GAP_FAR;
import package::bodies::orbitTrail::constants::BODY_GAP_NEAR;
import package::bodies::orbitTrail::constants::SEGMENTS;
import package::lib::math::TAU;

const NEWTON_STEPS: u32 = 3u;

struct ConicHit {
  // Of the orbit point nearest the pixel on screen, radians.
  eccentricAnomaly: f32,
  // Screen distance from the line, px.
  dist: f32,
};

// 'centre + cos E * major + sin E * minor' is the orbit point's homogeneous pixel (x, y, w).
// Discards a fragment 'halfWidthPx' or farther from the line, or whose nearest point is behind the eye.
fn conicHit(centre: vec3<f32>, major: vec3<f32>, minor: vec3<f32>, startAnomaly: f32, fragPx: vec2<f32>, halfWidthPx: f32) -> ConicHit {
  // One ribbon segment: the start is never farther off than that.
  let maxStep = TAU / f32(SEGMENTS);
  var anomaly = startAnomaly;
  for (var i = 0u; i < NEWTON_STEPS; i++) {
    let c = cos(anomaly);
    let s = sin(anomaly);
    let h = centre + c * major + s * minor;
    let dh = c * minor - s * major;
    let p = h.xy / h.z;
    let dp = (dh.xy - p * dh.z) / h.z;
    let t = normalize(dp);
    // Homogeneous residual, not px: it is linear in E along a straight 3D line, so perspective
    // costs no steps on a stretch running from near the eye into a sharp turn. The floor holds
    // past the line's vanishing point, where dg.t changes sign.
    let g = h.xy - fragPx * h.z;
    let dg = dh.xy - fragPx * dh.z;
    anomaly -= clamp(dot(g, t) / max(dot(dg, t), 0.02 * h.z * length(dp)), -maxStep, maxStep);
  }

  let h = centre + cos(anomaly) * major + sin(anomaly) * minor;
  let dist = length(fragPx - h.xy / h.z);
  // Keep-form: NaN compares false, so it discards.
  if (!(h.z > 0.0 && dist < halfWidthPx)) {
    discard;
  }
  return ConicHit(anomaly, dist);
}

// Mean anomaly by which the point at 'eccentricAnomaly' trails the body, in [0, TAU).
// Forward Kepler M = E - e*sin(E): closed-form, no GPU root-find.
fn anomalyBehindBody(eccentricAnomaly: f32, eccentricity: f32, bodyMeanAnomaly: f32) -> f32 {
  let raw = bodyMeanAnomaly - (eccentricAnomaly - eccentricity * sin(eccentricAnomaly));
  return raw - TAU * floor(raw / TAU);
}

// The eye-relative 3D orbit point (km) at 'eccentricAnomaly'.
fn orbitPoint(eccentricAnomaly: f32, centre: vec3<f32>, major: vec3<f32>, minor: vec3<f32>) -> vec3<f32> {
  return centre + cos(eccentricAnomaly) * major + sin(eccentricAnomaly) * minor;
}

// Visibility of a trail fragment past the trail's own body. WHERE is judged in screen px, so a line
// heading at the camera cannot cross the disc either: 'gapPx' is the body's centre (xy), the radius
// hidden (z) and the radius whole (w). WHICH STRETCH is 'fromBody', radians of mean anomaly.
fn bodyGap(fragPx: vec2<f32>, gapPx: vec4<f32>, fromBody: f32) -> f32 {
  // No gap; smoothstep with equal edges is undefined.
  if (gapPx.w <= 0.0) {
    return 1.0;
  }
  let gap = smoothstep(gapPx.z, gapPx.w, distance(fragPx, gapPx.xy));
  return mix(gap, 1.0, smoothstep(BODY_GAP_NEAR, BODY_GAP_FAR, fromBody));
}
