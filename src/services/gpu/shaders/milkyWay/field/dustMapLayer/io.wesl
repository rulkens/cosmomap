// dustMapLayer/io.wesl — the map-read dust layer: its uniform block and the
// vertex-to-fragment interface. Lengths are world units, disc plane XZ.

struct DustLayer {
  // Half-width of the column square, and the radius the dust ends at.
  rMax: f32,
  // Face-on V-band tau of a column texel of 1 (the annulus mean).
  meanColumnTau: f32,
  // sech^2 reference height H of the vertical shape.
  height: f32,
  warpStrength: f32,
  warpTwist: f32,
  warpStartRadius: f32,
  // The camera window: how far from the eye it is baked (0 = none), its voxel
  // side, and its height step in H (dustWindowBake.wesl).
  windowRadius: f32,
  windowCell: f32,
  windowLevelStep: f32,
  _pad0: f32,
  _pad1: f32,
  _pad2: f32,
}

struct DustLayerOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
}
