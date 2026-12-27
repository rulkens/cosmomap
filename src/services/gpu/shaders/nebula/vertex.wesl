// The unit cube through the nebula's model matrix; the fragment rebuilds the ray from worldPos.

import package::nebula::io::NebulaUniforms;
import package::scalarVolume::io::VsOut;

@group(0) @binding(0) var<uniform> uniforms: NebulaUniforms;

@vertex
fn vs_main(@location(0) cornerLocal: vec3<f32>) -> VsOut {
  let worldPos4 = uniforms.modelMatrix * vec4<f32>(cornerLocal, 1.0);
  var out: VsOut;
  out.clip = uniforms.cam.viewProj * worldPos4;
  out.worldPos = worldPos4.xyz;
  return out;
}
