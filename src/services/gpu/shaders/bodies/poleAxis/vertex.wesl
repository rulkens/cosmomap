// poleAxis/vertex.wesl — one pole axis as a screen-space quad. The vp is rebased about the eye
// and emits near-plane clip units (near0OverlayVpF32), so it consumes eye-relative Mpc.

import package::bodies::poleAxis::io::PoleAxisSegment;
import package::bodies::poleAxis::io::PoleAxisUniforms;
import package::bodies::poleAxis::io::VSOut;
import package::lib::segmentQuad::expandSegmentQuad;

@group(0) @binding(2) var<uniform> uniforms: PoleAxisUniforms;

const MPC_TO_KM: f32 = 3.0856775814913673e19;

@vertex
fn vs(@builtin(vertex_index) vid: u32, axis: PoleAxisSegment) -> VSOut {
  var cornerX = array<f32, 6>(0.0, 0.0, 1.0, 1.0, 0.0, 1.0);
  var cornerY = array<f32, 6>(0.0, 1.0, 0.0, 0.0, 1.0, 1.0);
  let corner = vec2<f32>(cornerX[vid], cornerY[vid]);

  var out: VSOut;
  let quad = expandSegmentQuad(uniforms.cam, axis.south, axis.north, corner, 0.5 * uniforms.widthPx);
  // Depthless HDR target: pin z mid-range so no near/far plane clips the quad.
  out.clip = vec4<f32>(quad.clip.xy, 0.5 * quad.clip.w, quad.clip.w);
  // The occlusion test reads the eye-relative point under each fragment.
  out.relKm = mix(axis.south, axis.north, quad.t) * MPC_TO_KM;
  out.side = corner.y * 2.0 - 1.0;
  out.along = quad.t * 2.0 - 1.0;
  out.color = axis.color * axis.opacity;
  return out;
}
