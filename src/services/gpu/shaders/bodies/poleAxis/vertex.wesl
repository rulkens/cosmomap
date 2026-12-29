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
  // Km before any squaring: a small moon's Mpc lengths squared are near f32 denormals.
  let southKm = axis.south * MPC_TO_KM;
  let northKm = axis.north * MPC_TO_KM;
  // The occlusion test reads the eye-relative point under each fragment.
  out.relKm = mix(southKm, northKm, quad.t);
  // The axis is the ring plane's normal, so by symmetry the ring test needs no body frame:
  // only the eye's height along the axis and its distance from it.
  let centreKm = 0.5 * (southKm + northKm);
  let halfKm = 0.5 * (northKm - southKm);
  let halfSq = dot(halfKm, halfKm);
  let eyeHeight = -dot(centreKm, halfKm) / halfSq;
  let eyeLateral = length(centreKm + eyeHeight * halfKm) / sqrt(halfSq);
  out.eyeLateralHeight = vec2<f32>(eyeLateral, eyeHeight);
  out.ringRadii = axis.ringRadii;
  out.side = corner.y * 2.0 - 1.0;
  out.along = quad.t * 2.0 - 1.0;
  out.color = axis.color * axis.opacity;
  return out;
}
