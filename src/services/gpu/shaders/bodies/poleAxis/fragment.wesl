// poleAxis/fragment.wesl — soft-edged additive stroke, hidden by the body it runs through and
// fading from each pole out to its tip.

import package::bodies::poleAxis::io::VSOut;
import package::lib::trailOcclusion::trailClearance;

@fragment
fn fs(in: VSOut) -> @location(0) vec4<f32> {
  // Before any discard: the limb ramp inside takes screen derivatives.
  let clear = trailClearance(in.relKm, in.clip.xy);
  let stroke = 1.0 - smoothstep(0.0, 1.0, abs(in.side));
  // 0.5 is the pole: 1 / POLE_AXIS_REACH_RADII.
  let fade = 1.0 - smoothstep(0.5, 1.0, abs(in.along));
  return vec4<f32>(in.color * stroke * clear * fade, 1.0);
}
