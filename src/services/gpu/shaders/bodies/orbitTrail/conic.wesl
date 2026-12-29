// orbitTrail/conic.wesl — which point of a projected orbit a pixel is on, and
// how far from the line: shared by the visual and pick fragments. One matrix
// 'Ginv' (pixel -> orbital plane, streamed as its three columns) back-projects
// the pixel; every quantity reads off that one product. Full derivations
// (Sampson vs plane-space distance, dpdx/dpdy vs analytic gradient, f32
// safety, discard-vs-zero) live in docs/references/orbit-trail-fragment-math.md.

import package::bodies::orbitTrail::constants::BODY_GAP_FAR;
import package::bodies::orbitTrail::constants::BODY_GAP_FULL;
import package::bodies::orbitTrail::constants::BODY_GAP_GONE;
import package::bodies::orbitTrail::constants::BODY_GAP_NEAR;

// Newton-consistency tolerance for the horizon rejection below.
const REFINE_TOL: f32 = 0.25;

struct ConicHit {
  // Orbital-plane coordinates of the pixel, in units of the semi-axes.
  plane: vec2<f32>,
  // Screen distance from the line, px.
  dist: f32,
};

// Discards a fragment 'halfWidthPx' or farther from the line, or behind the horizon.
fn conicHit(ginv0: vec3<f32>, ginv1: vec3<f32>, ginv2: vec3<f32>, fragPx: vec2<f32>, halfWidthPx: f32) -> ConicHit {
  let ginv = mat3x3<f32>(ginv0, ginv1, ginv2);
  // '@builtin(position)': top-left origin, y-down — composeOrbitConic's viewport convention.
  let planePoint = ginv * vec3<f32>(fragPx, 1.0);

  // planePoint.z = 1/clip-w; the conic's projective image includes the behind-camera arc (w < 0).
  if (planePoint.z <= 0.0) {
    discard;
  }

  let planeXy = planePoint.xy;
  let projectiveWeight = planePoint.z;

  // Gradient measured with dpdx/dpdy, not derived analytically (doc: why the gradient...).
  // Do NOT reintroduce Dekker/TwoSum here: this toolchain's fast-math breaks it, hardware-verified.
  let conicRadius = length(planeXy) / projectiveWeight;
  let gradPx = vec2<f32>(dpdx(conicRadius), dpdy(conicRadius));
  let dist = abs(conicRadius - 1.0) / max(length(gradPx), 1e-30);

  // NaN fails closed: '!(dist < halfWidthPx)' is also true for NaN, so a degenerate Ginv discards.
  if (!(dist < halfWidthPx)) {
    discard;
  }

  // Horizon rejection: 'dist' is first-order and collapses near the horizon; verify by stepping.
  let gradDir = gradPx / max(length(gradPx), 1e-30);
  let steppedPx = fragPx - sign(conicRadius - 1.0) * dist * gradDir;
  let steppedPlanePoint = ginv * vec3<f32>(steppedPx, 1.0);
  let steppedConicRadius = length(steppedPlanePoint.xy / steppedPlanePoint.z);
  // Keep-form: a NaN comparison is always false, so requiring KEEP true (not reject-form) routes a non-finite steppedConicRadius into this discard too.
  if (!(steppedPlanePoint.z > 0.0 && abs(steppedConicRadius - 1.0) < REFINE_TOL)) {
    discard;
  }

  return ConicHit(planeXy / projectiveWeight, dist);
}

// The eye-relative 3D orbit point (km) at orbital-plane coordinates 'plane'.
fn orbitPoint(plane: vec2<f32>, centre: vec3<f32>, major: vec3<f32>, minor: vec3<f32>) -> vec3<f32> {
  return centre + plane.x * major + plane.y * minor;
}

// Visibility of the eye-relative trail point past the trail's own body. The gap is judged as seen
// from the eye, so a line heading at the camera cannot cross the disc either, and applies only to
// points near the body in 3D. 'gapSphere' is the body's eye-relative centre (km) and the gap unit
// (km); 'major' is the orbit's semi-major vector (km).
fn bodyGap(pointKm: vec3<f32>, gapSphere: vec4<f32>, major: vec3<f32>) -> f32 {
  // No gap; smoothstep with equal edges is undefined.
  if (gapSphere.w <= 0.0) {
    return 1.0;
  }
  let dir = normalize(pointKm);
  // The max() keeps rays pointing away from the body out of the gap.
  let missKm = length(max(dot(dir, gapSphere.xyz), 0.0) * dir - gapSphere.xyz);
  let gap = smoothstep(BODY_GAP_GONE * gapSphere.w, BODY_GAP_FULL * gapSphere.w, missKm);
  let along = length(pointKm - gapSphere.xyz) / length(major);
  return mix(gap, 1.0, smoothstep(BODY_GAP_NEAR, BODY_GAP_FAR, along));
}
