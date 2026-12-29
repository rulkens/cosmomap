// poleAxis/fragment.wesl — soft-edged additive stroke, hidden by the body it runs through, dimmed
// behind the body's rings and fading from each pole out to its tip.

import package::bodies::poleAxis::io::VSOut;
import package::lib::trailOcclusion::trailClearance;
import package::lib::ringStrip::ringAlphaOnRay;

@group(0) @binding(3) var ringSampler: sampler;
@group(0) @binding(4) var ringTexture: texture_2d<f32>;

// Keeps 1 / viewCosine finite for an eye in the ring plane.
const VIEW_COSINE_MIN: f32 = 1e-4;

// The rings write no depth, so the line dims itself where the eye sees it through them.
fn ringTransmission(eye: vec2<f32>, along: f32, radii: vec2<f32>) -> f32 {
  let origin = vec3<f32>(eye.x, 0.0, eye.y);
  let dir = vec3<f32>(0.0, 0.0, along) - origin;
  let alpha = ringAlphaOnRay(ringTexture, ringSampler, origin, dir, 1.0, radii.x, radii.y);
  let viewCosine = max(abs(normalize(dir).z), VIEW_COSINE_MIN);
  // The slab law: the strip stores normal-incidence opacity.
  return pow(1.0 - alpha, 1.0 / viewCosine);
}

@fragment
fn fs(in: VSOut) -> @location(0) vec4<f32> {
  // Before any discard: the limb ramp inside takes screen derivatives.
  let clear = trailClearance(in.relKm, in.clip.xy);
  let stroke = 1.0 - smoothstep(0.0, 1.0, abs(in.side));
  // 0.5 is the pole: 1 / POLE_AXIS_REACH_RADII.
  let fade = 1.0 - smoothstep(0.5, 1.0, abs(in.along));
  let rings = ringTransmission(in.eyeLateralHeight, in.along, in.ringRadii);
  return vec4<f32>(in.color * stroke * clear * fade * rings, 1.0);
}
