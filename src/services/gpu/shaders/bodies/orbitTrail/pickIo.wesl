// orbitTrail/pickIo.wesl — the pick's extra instance data and its varyings.

// Follows 'OrbitInstance' (locations 1..10) in the pick's own instance buffer.
struct OrbitPickInstance {
  // The packed pick word of the body this trail belongs to.
  @location(11) pickId: u32,
  // Hit half width and the neighbour reach bound, both canvas px.
  @location(12) pickPx: vec2<f32>,
};

struct PickVSOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) @interpolate(flat) pxCentre: vec3<f32>,
  @location(1) @interpolate(flat) pxMajor: vec3<f32>,
  @location(2) @interpolate(flat) pxMinor: vec3<f32>,
  @location(3) @interpolate(flat) occCentre: vec3<f32>,
  @location(4) @interpolate(flat) occMajor: vec3<f32>,
  @location(5) @interpolate(flat) occMinor: vec3<f32>,
  @location(6) @interpolate(flat) pickId: u32,
  @location(7) @interpolate(flat) halfWidthPx: f32,
  @location(8) @interpolate(flat) gapPx: vec4<f32>,
  @location(9) eccentricAnomaly: f32,
  @location(10) @interpolate(flat) eccentricity: f32,
  @location(11) @interpolate(flat) meanAnomaly: f32,
};
