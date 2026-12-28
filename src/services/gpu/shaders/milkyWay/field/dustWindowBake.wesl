// milkyWay/field/dustWindowBake.wesl — tiles of the camera window: a volume of
// dust density around the eye, x and z wrapping over the world, y the height over
// the warped mid-plane. Density = column x S x M, renormalised so every column
// keeps the map's total. M: tilted sheets, small dark clouds and ragged edges
// (docs/research/galaxy-dust-structure.md section 5, sheet grain).

import package::milkyWay::field::dustNoise::noise;
import package::milkyWay::field::dustShapeCode::shapeShare;
import package::milkyWay::field::dustWindowCode::encodeDensity;
import package::milkyWay::field::dustWindowCode::decodeDensity;

struct DustWindowBake {
  // Half-width of the column square and of the shape volume.
  rMax: f32,
  // sech^2 reference height H, world units.
  height: f32,
  // Voxel side in world units, and height step in H.
  cell: f32,
  levelStep: f32,
  // Real parsecs per world unit.
  pcPerUnit: f32,
}

const TILE: u32 = 16u;
const LEVELS: u32 = 64u;
// Sum of three ridge octaves: mean and std of (1-|v|)^4 noise, weights 1, .6, .36.
const RIDGE_MEAN: f32 = 1.263;
const RIDGE_STD: f32 = 0.437;
const SHEET_SIGMA: f32 = 1.0;
const CLOUD_GAIN: f32 = 2.2;
const EDGE_SIGMA: f32 = 0.45;

@group(0) @binding(0) var<uniform> bake: DustWindowBake;
@group(0) @binding(1) var columnTex: texture_2d<f32>; // r = mean column
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var shapeTex: texture_2d_array<f32>; // cumulative fraction by height
@group(0) @binding(4) var<storage, read> tiles: array<vec2<i32>>; // world tile indices
@group(0) @binding(5) var dst: texture_storage_3d<rgba8unorm, write>;
@group(0) @binding(6) var finer: texture_3d<f32>;

fn rawNoise(point: vec3<f32>, salt: u32) -> f32 {
  return noise(point, salt) / 2.496;
}

// The grain at a point in real pc.
fn grain(point: vec3<f32>) -> f32 {
  let warp = vec3<f32>(noise(point / 160.0, 80u), noise(point / 160.0, 81u), noise(point / 160.0, 82u));
  let bent = point + 80.0 * warp;
  // Fixed tilts, so lattice planes are not horizontal and octaves do not align.
  let first = mat3x3<f32>(0.36, -0.8, 0.48, 0.48, 0.6, 0.64, -0.8, 0.0, 0.6) * bent;
  let second = mat3x3<f32>(0.6, 0.0, -0.8, 0.64, 0.6, 0.48, 0.48, -0.8, 0.36) * bent;
  var sum = 0.0;
  var ridge = pow(1.0 - abs(rawNoise(first / 128.0, 60u)), 4.0);
  let broad = ridge;
  sum += ridge;
  ridge = pow(1.0 - abs(rawNoise(second / 64.0, 61u)), 4.0);
  sum += 0.6 * ridge;
  ridge = pow(1.0 - abs(rawNoise(bent / 32.0, 62u)), 4.0);
  sum += 0.36 * ridge;
  // Small dark clouds sit on the broad sheets.
  let cloud = smoothstep(0.35, 0.75, rawNoise(bent / 40.0, 63u)) * smoothstep(0.3, 0.9, broad);
  let edge = rawNoise(bent / 22.0, 64u) * 2.496;
  return exp(SHEET_SIGMA * (sum - RIDGE_MEAN) / RIDGE_STD + CLOUD_GAIN * cloud + EDGE_SIGMA * edge);
}

fn wrapped(cell: vec2<i32>, side: i32) -> vec2<u32> {
  return vec2<u32>((cell % side + side) % side);
}

@compute @workgroup_size(4, 4)
fn cs(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.z >= arrayLength(&tiles)) {
    return;
  }
  let cell = tiles[gid.z] * i32(TILE) + vec2<i32>(gid.xy);
  let world = (vec2<f32>(cell) + 0.5) * bake.cell;
  let uv = world * (0.5 / bake.rMax) + 0.5;
  let texel = 2.0 * bake.rMax / f32(textureDimensions(columnTex).x);
  var column = 0.0;
  if (all(abs(world) < vec2<f32>(bake.rMax))) {
    column = textureSampleLevel(columnTex, smp, uv, max(log2(bake.cell / texel), 0.0)).r;
  }

  var density: array<f32, LEVELS>;
  var total = 0.0;
  for (var level = 0u; level < LEVELS; level++) {
    density[level] = 0.0;
    if (column > 0.0) {
      let height = (f32(level) + 0.5 - 0.5 * f32(LEVELS)) * bake.levelStep;
      // No footprint: the finest mip.
      let shape = shapeShare(shapeTex, smp, uv, height - 0.5 * bake.levelStep, height + 0.5 * bake.levelStep, vec2<f32>(0.0), vec2<f32>(0.0));
      if (shape > 0.0) {
        density[level] = shape * grain(vec3<f32>(world * bake.pcPerUnit, height * bake.height * bake.pcPerUnit).xzy);
        total += density[level];
      }
    }
  }
  let scale = column / max(total * bake.levelStep, 1e-20);
  let slot = wrapped(cell, i32(textureDimensions(dst).x));
  for (var level = 0u; level < LEVELS; level++) {
    let code = encodeDensity(density[level] * scale);
    textureStore(dst, vec3<u32>(slot.x, level, slot.y), vec4<f32>(code, 0.0, 0.0, 1.0));
  }
}

// One mip of the same tiles: the mean density of 2x2x2, which keeps the column.
@compute @workgroup_size(4, 4)
fn csMip(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(num_workgroups) groups: vec3<u32>,
) {
  if (gid.z >= arrayLength(&tiles)) {
    return;
  }
  let dims = textureDimensions(dst);
  // The tile's side at this mip: the dispatch covers it exactly.
  let side = groups.x * 4u;
  let slot = wrapped(tiles[gid.z] * i32(side) + vec2<i32>(gid.xy), i32(dims.x));
  for (var level = 0u; level < dims.y; level++) {
    let corner = vec3<u32>(slot.x, level, slot.y) * 2u;
    var sum = 0.0;
    for (var child = 0u; child < 8u; child++) {
      let offset = vec3<u32>(child & 1u, (child >> 1u) & 1u, child >> 2u);
      sum += decodeDensity(textureLoad(finer, corner + offset, 0).r);
    }
    textureStore(dst, vec3<u32>(slot.x, level, slot.y), vec4<f32>(encodeDensity(sum / 8.0), 0.0, 0.0, 1.0));
  }
}
