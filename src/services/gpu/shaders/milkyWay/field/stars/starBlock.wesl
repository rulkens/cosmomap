// The fluctuation of the unresolved stars, summed along the ray: a block of 3D
// stars, 16 texels thick, stored as seen at 16 x 16 ray slopes (starBlockTexels).
// A texel is matched to the pixel, in two octaves fixed in the galaxy, so zooming
// cross-dissolves and nothing slides. The plan is tiled from random places of the
// block; a grain a pixel fine shows no seam, so no two are blended.

import package::milkyWay::field::stars::starStatistics::PARSEC;
import package::milkyWay::field::stars::tiling::cornersOf;
import package::milkyWay::field::stars::tiling::tileOf;

@group(0) @binding(32) var blockTex: texture_3d<f32>; // r old, g young
@group(0) @binding(33) var blockSmp: sampler; // repeats in u and v

const SIDE: f32 = 128.0;
const SLOPES: f32 = 16.0;
const STEP: f32 = 0.25;
// A tile's width, in texels.
const CELL: f32 = 40.0;

// The slope the table is read at: true up to 1.2, then eased to its last entry.
fn tableSlope(slope: vec2<f32>) -> vec2<f32> {
  const KNEE: f32 = 1.2;
  const LIMIT: f32 = 1.875;
  let over = max(abs(slope) - KNEE, vec2<f32>(0.0));
  let eased = min(abs(slope), vec2<f32>(KNEE)) + (LIMIT - KNEE) * (vec2<f32>(1.0) - exp(-over / (LIMIT - KNEE)));
  return sign(slope) * eased;
}

fn octaveRead(point: vec2<f32>, slope: vec2<f32>, octave: f32) -> vec2<f32> {
  let texels = point / (exp2(octave) * PARSEC);
  let around = cornersOf(texels / CELL);
  let weight = around.weight;
  var corner = select(around.b, around.c, weight.z > weight.y);
  if (weight.x >= max(weight.y, weight.z)) {
    corner = around.a;
  }
  let tile = tileOf(corner, u32(i32(octave) + 64));
  let uv = tile.turn * texels / SIDE + tile.offset;
  let entry = (tableSlope(tile.turn * slope) / STEP) + 0.5 * (SLOPES - 1.0);
  let row = min(floor(entry.y), SLOPES - 2.0);
  let column = clamp(entry.x, 0.0, SLOPES - 1.0) + 0.5;
  let low = textureSampleLevel(blockTex, blockSmp, vec3<f32>(uv, (row * SLOPES + column) / (SLOPES * SLOPES)), 0.0).rg;
  let high = textureSampleLevel(blockTex, blockSmp, vec3<f32>(uv, ((row + 1.0) * SLOPES + column) / (SLOPES * SLOPES)), 0.0).rg;
  // Stored as n / 5.
  return mix(low, high, saturate(entry.y - row)) * 5.0;
}

// Unit fluctuation of the old and young light where a ray of plan slope 'slope'
// per unit height crosses the mid-plane at 'point', in a pixel 'width' pc wide.
// The blank texture before the block lands reads 0.
fn starNoise(point: vec2<f32>, slope: vec2<f32>, width: f32) -> vec2<f32> {
  let level = log2(width);
  let finer = floor(level);
  let share = (level - finer) * 1.5707963;
  let near = octaveRead(point, slope, finer);
  let far = octaveRead(point, slope, finer + 1.0);
  return near * cos(share) + far * sin(share);
}
