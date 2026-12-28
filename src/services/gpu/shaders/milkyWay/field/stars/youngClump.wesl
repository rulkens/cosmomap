// The young light's clumping: a factor of mean 1 from a 3D field
// (youngClumpField), for the composite its mean along the ray. The plan is
// tiled from random places of it, blended where tiles meet.

import package::milkyWay::field::stars::starStatistics::PARSEC;
import package::milkyWay::field::stars::starBlock::tableSlope;
import package::milkyWay::field::stars::tiling::cornersOf;
import package::milkyWay::field::stars::tiling::tileOf;
import package::milkyWay::field::stars::tiling::Tile;

@group(0) @binding(36) var clumpColumnTex: texture_3d<f32>;
@group(0) @binding(37) var clumpSmp: sampler; // repeats in u and v
@group(0) @binding(38) var clumpFieldTex: texture_3d<f32>;

const SIDE: f32 = 128.0;
const DEPTH: f32 = 32.0;
const TEXEL: f32 = 6.0; // pc
const SLOPES: f32 = 16.0;
const STEP: f32 = 0.25;
const MIPS: f32 = 5.0;
const FIELD_RANGE: f32 = 512.0;
const COLUMN_RANGE: f32 = 512.0;
// A tile's width, texels; how far under the largest of a triangle's weights
// another may be and still be blended in.
const CELL: f32 = 48.0;
const BAND: f32 = 0.2;
// Share of the young light, under 500 Myr, that is still grouped, the field's; the
// rest has spread out. Clusters lose their correlation past 40 Myr (Grasha et
// al. 2017, ApJ 840, 113), and BC03 at a constant rate puts 0.40 of the g light
// of those under 500 Myr in the younger.
const GROUPED: f32 = 0.4;
// The mean of the stored texels, which a blend keeps with their variance: in the
// field, and in the column table level by level.
const FIELD_MEAN: f32 = 0.0513;
const COLUMN_MEANS: array<f32, 5> = array<f32, 5>(0.1579, 0.1637, 0.1745, 0.1888, 0.2010);

struct Blend {
  tiles: array<Tile, 3>,
  // 0 for a tile that is not read.
  weight: vec3<f32>,
}

fn blendAt(point: vec2<f32>) -> Blend {
  let around = cornersOf(point / (CELL * TEXEL * PARSEC));
  let most = max(around.weight.x, max(around.weight.y, around.weight.z));
  return Blend(array<Tile, 3>(tileOf(around.a, 3u), tileOf(around.b, 3u), tileOf(around.c, 3u)),
    max((around.weight - most) / BAND + 1.0, vec3<f32>(0.0)));
}

// The factor of blended reads: 'sum' of the weighted stored texels about their mean.
fn factorOf(sum: f32, weight: vec3<f32>, mean: f32, range: f32) -> f32 {
  let stored = max(mean + sum / length(weight), 0.0);
  let squared = stored * stored;
  return mix(1.0, squared * squared * range, GROUPED);
}

// The factor at a point of the plan 'height' pc over the disc's middle.
fn youngClumpAt(point: vec2<f32>, height: f32) -> f32 {
  var blend = blendAt(point);
  let slice = (height / TEXEL + 0.5 * DEPTH) / DEPTH;
  var sum = 0.0;
  for (var read = 0; read < 3; read++) {
    if (blend.weight[read] > 0.0) {
      let tile = blend.tiles[read];
      let uv = tile.turn * point / (SIDE * TEXEL * PARSEC) + tile.offset;
      let stored = textureSampleLevel(clumpFieldTex, clumpSmp, vec3<f32>(uv, slice), 0.0).r;
      // Nothing is stored before the field lands.
      sum += blend.weight[read] * (select(stored, FIELD_MEAN, stored == 0.0) - FIELD_MEAN);
    }
  }
  return factorOf(sum, blend.weight, FIELD_MEAN, FIELD_RANGE);
}

// The factor's mean along a ray of plan slope 'slope' per unit height that
// crosses the middle at 'point', in a pixel 'width' pc wide.
fn youngClumpAlong(point: vec2<f32>, slope: vec2<f32>, width: f32) -> f32 {
  let level = clamp(log2(width / TEXEL), 0.0, MIPS - 1.0);
  let columns = SLOPES / exp2(floor(level));
  let mean = mix(COLUMN_MEANS[u32(level)], COLUMN_MEANS[min(u32(level) + 1u, 4u)], fract(level));
  var blend = blendAt(point);
  var sum = 0.0;
  for (var read = 0; read < 3; read++) {
    if (blend.weight[read] > 0.0) {
      let tile = blend.tiles[read];
      let entry = tableSlope(tile.turn * slope) / STEP + 0.5 * (SLOPES - 1.0);
      let row = min(floor(entry.y), SLOPES - 2.0);
      let column = (0.5 + clamp(entry.x / (SLOPES - 1.0), 0.0, 1.0) * (columns - 1.0)) / columns;
      let uv = tile.turn * point / (SIDE * TEXEL * PARSEC) + tile.offset;
      let low = textureSampleLevel(clumpColumnTex, clumpSmp, vec3<f32>(uv, (row + column) / SLOPES), level).r;
      let high = textureSampleLevel(clumpColumnTex, clumpSmp, vec3<f32>(uv, (row + 1.0 + column) / SLOPES), level).r;
      let stored = mix(low, high, saturate(entry.y - row));
      sum += blend.weight[read] * (select(stored, mean, stored == 0.0) - mean);
    }
  }
  return factorOf(sum, blend.weight, mean, COLUMN_RANGE);
}
