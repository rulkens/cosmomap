// mapPreview/io.wesl — the flat map preview's varyings.

struct MapPreviewOut {
  @builtin(position) pos: vec4<f32>,
  // The map square's own coordinate at this point of the disc.
  @location(0) uv: vec2<f32>,
}
