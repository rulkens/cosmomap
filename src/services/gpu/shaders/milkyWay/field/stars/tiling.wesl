// tiling.wesl — reads of a repeating texture that show no period: the plan is cut
// into triangles, and every corner of them reads the texture from its own random
// place, turned its own random way (Heitz & Neyret 2018, HPG). A ray's slope
// turns with the read, so that a column table stays one 3D field.

struct Corners {
  a: vec2<i32>,
  b: vec2<i32>,
  c: vec2<i32>,
  // Barycentric weights of a, b and c.
  weight: vec3<f32>,
}

struct Tile {
  turn: mat2x2<f32>,
  // In periods of the texture.
  offset: vec2<f32>,
}

// The triangle round 'point', in cells of an equilateral grid.
fn cornersOf(point: vec2<f32>) -> Corners {
  let skewed = vec2<f32>(point.x - 0.57735027 * point.y, 1.15470054 * point.y);
  let base = vec2<i32>(floor(skewed));
  let part = fract(skewed);
  let third = 1.0 - part.x - part.y;
  if (third > 0.0) {
    return Corners(base, base + vec2<i32>(0, 1), base + vec2<i32>(1, 0), vec3<f32>(third, part.y, part.x));
  }
  return Corners(base + vec2<i32>(1, 1), base + vec2<i32>(1, 0), base + vec2<i32>(0, 1),
    vec3<f32>(-third, 1.0 - part.y, 1.0 - part.x));
}

fn tileOf(corner: vec2<i32>, salt: u32) -> Tile {
  // Jarzynski & Olano 2020, pcg3d.
  var mixed = vec3<u32>(bitcast<vec2<u32>>(corner), salt) * 1664525u + 1013904223u;
  mixed.x += mixed.y * mixed.z; mixed.y += mixed.z * mixed.x; mixed.z += mixed.x * mixed.y;
  mixed ^= mixed >> vec3<u32>(16u);
  mixed.x += mixed.y * mixed.z; mixed.y += mixed.z * mixed.x; mixed.z += mixed.x * mixed.y;
  let drawn = vec3<f32>(mixed >> vec3<u32>(8u)) / 16777216.0;
  let angle = 6.2831853 * drawn.z;
  return Tile(mat2x2<f32>(cos(angle), sin(angle), -sin(angle), cos(angle)), drawn.xy);
}
