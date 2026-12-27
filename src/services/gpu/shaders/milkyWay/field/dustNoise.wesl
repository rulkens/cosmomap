// milkyWay/field/dustNoise.wesl — the value noise the dust bakes share: a
// deterministic function of position, so the same place always bakes the same dust.

// Lattice uniform(-1, 1) value noise times this has unit std.
const NOISE_UNIT: f32 = 2.496;

fn hash(cell: vec3<i32>, salt: u32) -> f32 {
  var state = bitcast<vec3<u32>>(cell) * vec3<u32>(1597334673u, 3812015801u, 2798796415u);
  var mixed = (state.x ^ state.y ^ state.z ^ (salt * 2654435761u)) * 747796405u + 2891336453u;
  mixed = ((mixed >> ((mixed >> 28u) + 4u)) ^ mixed) * 277803737u;
  return f32((mixed >> 22u) ^ mixed) * (2.0 / 4294967295.0) - 1.0;
}

// Quintic value noise, unit std.
fn noise(point: vec3<f32>, salt: u32) -> f32 {
  let base = vec3<i32>(floor(point));
  let frac = point - floor(point);
  let fade = frac * frac * frac * (frac * (frac * 6.0 - 15.0) + 10.0);
  let low = mix(
    mix(hash(base, salt), hash(base + vec3<i32>(1, 0, 0), salt), fade.x),
    mix(hash(base + vec3<i32>(0, 1, 0), salt), hash(base + vec3<i32>(1, 1, 0), salt), fade.x),
    fade.y,
  );
  let high = mix(
    mix(hash(base + vec3<i32>(0, 0, 1), salt), hash(base + vec3<i32>(1, 0, 1), salt), fade.x),
    mix(hash(base + vec3<i32>(0, 1, 1), salt), hash(base + vec3<i32>(1, 1, 1), salt), fade.x),
    fade.y,
  );
  return NOISE_UNIT * mix(low, high, fade.z);
}
