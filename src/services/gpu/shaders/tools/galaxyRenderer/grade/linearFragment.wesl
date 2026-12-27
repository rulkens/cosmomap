// grade/linearFragment.wesl — white balance, tint and saturation on the HDR scene, before the
// compositor's tone curve. gradeParams xyz: channel gain, w: saturation (1 = identity).

import package::lib::fullscreenTri::FullscreenOut;
import package::tools::galaxyRenderer::grade::io::{gradeSampler, gradeSource, gradeParams};

@fragment
fn fs(frag: FullscreenOut) -> @location(0) vec4<f32> {
  let scene = textureSample(gradeSource, gradeSampler, frag.uv);
  let balanced = scene.rgb * gradeParams.xyz;
  // About Rec.709 luma: 0 = greyscale, >1 pushes, and can push a channel below 0.
  let luma = dot(balanced, vec3<f32>(0.2126, 0.7152, 0.0722));
  return vec4<f32>(max(mix(vec3<f32>(luma), balanced, gradeParams.w), vec3<f32>(0.0)), scene.a);
}
