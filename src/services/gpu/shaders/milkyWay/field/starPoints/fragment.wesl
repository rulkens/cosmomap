// starPoints/fragment.wesl — the Gaia stars' dot (bodies/starPoints/), added into HDR.

import package::milkyWay::field::starPoints::io::StarSprite;
import package::lib::starPhotometry::starGlowProfile;

@fragment
fn fs(input: StarSprite) -> @location(0) vec4<f32> {
  // Past the rim the profile is negative.
  let glow = max(starGlowProfile(dot(input.offset, input.offset)), 0.0);
  return vec4<f32>(input.colour * (input.peak * glow), 0.0);
}
