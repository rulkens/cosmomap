// starPoints/io.wesl — a sprite's varying.

struct StarSprite {
  @builtin(position) position: vec4<f32>,
  // Offset from the centre in the dot's radii.
  @location(0) offset: vec2<f32>,
  // The glow's peak.
  @location(1) @interpolate(flat) peak: f32,
  // The star's colour at unit luminance, times what its dust lets through.
  @location(2) @interpolate(flat) colour: vec3<f32>,
}
