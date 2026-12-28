// grade/fragment.wesl — contrast, vignette and the optional gamma encode, after the tone curve.
// gradeParams x: contrast (1 = identity), y: vignette (0 = identity),
// z: gamma-encode flag (>0.5 applies pow(1/2.2)), w: unused padding.

import package::lib::fullscreenTri::FullscreenOut;
import package::tools::galaxyRenderer::grade::io::{gradeSampler, gradeSource, gradeParams};

@fragment
fn fs(frag: FullscreenOut) -> @location(0) vec4<f32> {
  var color = textureSample(gradeSource, gradeSampler, frag.uv).rgb;

  // About mid grey of what the screen is sent.
  color = clamp((color - vec3<f32>(0.5)) * gradeParams.x + vec3<f32>(0.5), vec3<f32>(0.0), vec3<f32>(1.0));

  // Vignette: a smooth radial darkening from 35% to 85% of the half-diagonal.
  let dist = distance(frag.uv, vec2<f32>(0.5, 0.5));
  color = color * (1.0 - gradeParams.y * smoothstep(0.35, 0.85, dist));

  if (gradeParams.z > 0.5) { color = pow(color, vec3<f32>(1.0 / 2.2)); }

  return vec4<f32>(color, 1.0);
}
