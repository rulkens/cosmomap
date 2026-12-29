// orbitTrail/fragment.wesl — the conic stroke ('conic.wesl') with a
// mean-anomaly trail falloff, for the additive HDR target (spec 3.3). Full
// derivations (forward Kepler, f32 safety) live in
// docs/references/orbit-trail-fragment-math.md.

import package::bodies::orbitTrail::conic::bodyGap;
import package::bodies::orbitTrail::conic::conicHit;
import package::bodies::orbitTrail::conic::orbitPoint;
import package::bodies::orbitTrail::constants::STROKE_PX;
import package::bodies::orbitTrail::io::VSOut;
import package::lib::math::TAU;
import package::lib::trailOcclusion::trailClearance;

// TRAIL_FLOOR keeps the far arc legible instead of fading to black.
const TRAIL_DECAY: f32 = 1.2;
const TRAIL_FLOOR: f32 = 0.3;

@fragment
fn fs(in: VSOut) -> @location(0) vec4<f32> {
  let hit = conicHit(in.ginv0, in.ginv1, in.ginv2, in.clip.xy, STROKE_PX);
  let ecc = atan2(hit.plane.y, hit.plane.x); // eccentric anomaly E

  let stroke = 1.0 - smoothstep(0.0, STROKE_PX, hit.dist);

  // The orbit point behind this fragment, eye-relative: hidden near the trail's own body, and
  // where a resolved body sits on the segment back to the eye.
  let orbitPointRelEye = orbitPoint(hit.plane, in.occCentre, in.occMajor, in.occMinor);
  let gap = bodyGap(orbitPointRelEye, in.gapSphere, in.occMajor);
  if (gap <= 0.0) {
    discard;
  }
  let clear = trailClearance(orbitPointRelEye, in.clip.xy);

  if (clear <= 0.0) {
    discard;
  }

  // Forward Kepler M = E - e*sin(E): closed-form, no GPU root-find (doc: why forward Kepler).
  let fragMeanAnomaly = ecc - in.eccentricity * sin(ecc);
  let raw = in.meanAnomaly - fragMeanAnomaly;
  let delta = raw - TAU * floor(raw / TAU);
  let brightness = TRAIL_FLOOR + (1.0 - TRAIL_FLOOR) * exp(-TRAIL_DECAY * delta);

  // 'in.alpha': per-orbit apparent-size fade, ramping to 0 as the orbit nears the cull threshold.
  return vec4<f32>(in.color * brightness * stroke * gap * clear * in.alpha, 1.0);
}

// Debug lens (debug.overlays['orbit-trail-impostor']): fills the impostor with the orbit's own colour, ignoring fade alpha so a faded-but-drawn orbit still shows its hull.
@fragment
fn fsImpostorRibbon(in: VSOut) -> @location(0) vec4<f32> {
  return vec4<f32>(in.color * 0.2, 1.0); // dimmed so overlapping hulls read as layers
}
