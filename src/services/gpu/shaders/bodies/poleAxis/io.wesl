// poleAxis/io.wesl — one instance is one body's axis, tip to tip through its centre.

import package::lib::camera::CameraUniforms;

// Tips are eye-relative Mpc: poleAxesOf subtracts the eye in f64.
struct PoleAxisSegment {
  @location(0) south: vec3<f32>,
  @location(1) north: vec3<f32>,
  @location(2) color: vec3<f32>,
  @location(3) opacity: f32,
};

// Group 0 bindings 0-1 belong to lib/trailOcclusion; this is binding 2.
struct PoleAxisUniforms {
  cam: CameraUniforms,
  widthPx: f32,
};

struct VSOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) relKm: vec3<f32>,
  // linear: an across-width coordinate (lib/segmentQuad.wesl's header).
  @location(1) @interpolate(linear) side: f32,
  // -1 at the south tip, +1 at the north tip.
  @location(2) along: f32,
  @location(3) color: vec3<f32>,
};
