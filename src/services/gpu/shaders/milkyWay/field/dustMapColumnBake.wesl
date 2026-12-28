// milkyWay/field/dustMapColumnBake.wesl — the ISM map's dust column resampled to
// a mipped world-xz square for the map-read dust layer (dustMapLayer/): r = mean
// column, g = mean square, relative to the map's area-weighted mean, so tau and
// geometry edits need no rebake. Both average linearly, so any filter footprint
// yields the variance inside it; 16-bit holds g - r^2 to about r^2 / 2000.

import package::milkyWay::ismMap::ismMapGrid::IsmMapGrid;
import package::milkyWay::ismMap::ismMapShear::ismMapRingRadius;

const PI: f32 = 3.14159265358979;
// Per axis. A cartesian texel spans up to ~4 log-polar cells near rMin.
const SUBSAMPLES: u32 = 4u;
// The mip filter's weights along each axis.
const BINOMIAL = vec4<f32>(0.125, 0.375, 0.375, 0.125);

@group(0) @binding(0) var srcTex: texture_2d<f32>; // packed ismMap, w = dust column
@group(0) @binding(1) var smp: sampler; // repeat in azimuth, clamp in ring
@group(0) @binding(2) var<uniform> grid: IsmMapGrid;
@group(0) @binding(3) var<storage, read> ringMeans: array<f32>; // dust row means
@group(0) @binding(4) var dst: texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var finer: texture_2d<f32>;

var<workgroup> annulusMean: f32;

@compute @workgroup_size(16, 16)
fn cs(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_index) localIndex: u32,
) {
  if (localIndex == 0u) {
    // Rings are log-spaced, so a ring's area goes as its radius squared.
    let rings = arrayLength(&ringMeans);
    var mass = 0.0;
    var area = 0.0;
    for (var ring = 0u; ring < rings; ring++) {
      let radius = ismMapRingRadius(ring, rings, grid.rMin, grid.rMax);
      mass += ringMeans[ring] * radius * radius;
      area += radius * radius;
    }
    annulusMean = mass / area;
  }
  workgroupBarrier();

  let dims = textureDimensions(dst);
  let cell = 2.0 * grid.rMax / f32(dims.x);
  var sum = 0.0;
  var sumSq = 0.0;
  for (var subY = 0u; subY < SUBSAMPLES; subY++) {
    for (var subX = 0u; subX < SUBSAMPLES; subX++) {
      let offset = (vec2<f32>(f32(subX), f32(subY)) + 0.5) / f32(SUBSAMPLES);
      let world = (vec2<f32>(gid.xy) + offset) * cell - vec2<f32>(grid.rMax);
      let radius = length(world);
      if (radius > grid.rMax) {
        continue;
      }
      let theta = atan2(world.y, world.x);
      let azT = theta / (2.0 * PI) + select(0.0, 1.0, theta < 0.0);
      // Inside the grid the rings are mirrored in log radius, finer towards the
      // centre and continuous at rMin, and fade to the inner ring's mean: a
      // column that stopped at rMin showed as a hard ellipse from close by.
      let ringT = log(max(radius, 1e-6) / grid.rMin) / log(grid.rMax / grid.rMin);
      var value = textureSampleLevel(srcTex, smp, vec2<f32>(azT, abs(ringT)), 0.0).w;
      if (radius < grid.rMin) {
        value = mix(ringMeans[0], value, smoothstep(0.0, grid.rMin, radius));
      }
      sum += value;
      sumSq += value * value;
    }
  }
  let count = f32(SUBSAMPLES * SUBSAMPLES);
  let scale = 1.0 / max(annulusMean, 1e-6);
  let column = sum / count * scale;
  let square = sumSq / count * scale * scale;
  textureStore(dst, vec2<i32>(gid.xy), vec4<f32>(column, square, 0.0, 0.0));
}

// One mip level from the finer one, over the four texels a side round the new one. A 2 x 2 box
// leaves a coarse level square in the map's axes, and dividing by it (dustSharpen) framed a
// bright nucleus's dust.
@compute @workgroup_size(16, 16)
fn csMip(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (any(gid.xy >= textureDimensions(dst))) {
    return;
  }
  let last = vec2<i32>(textureDimensions(finer)) - 1;
  let corner = vec2<i32>(gid.xy) * 2 - 1;
  var sum = vec4<f32>(0.0);
  for (var tapY = 0; tapY < 4; tapY++) {
    for (var tapX = 0; tapX < 4; tapX++) {
      let weight = BINOMIAL[tapX] * BINOMIAL[tapY];
      sum += weight * textureLoad(finer, clamp(corner + vec2<i32>(tapX, tapY), vec2<i32>(0), last), 0);
    }
  }
  textureStore(dst, vec2<i32>(gid.xy), sum);
}
