// milkyWay/dustNet/dustNetWrite.wesl — the refined column, resampled from the guide's radii to the
// map's, into the ISM map's channels
// (gas, stars, activity, dust). Stars and activity stay empty: nothing Map draws reads them.

struct DustWriteParams {
  ringStart: f32,
  ringStep: f32,
  span: f32,
  // Powers on the column over its guide, and on the column itself; 1 = as refined.
  detail: f32,
  contrast: f32,
  guideAz: u32,
  guideRings: u32,
  // The disc's end, shared with its light (lightMap.constants.ts): dust falls over a longer scale.
  endFrom: f32,
  endScale: f32,
  endFall: f32,
  scaleRatio: f32,
}

@group(0) @binding(0) var<uniform> settings: DustWriteParams;
@group(0) @binding(1) var<storage, read> column: array<f32>;
@group(0) @binding(2) var outMap: texture_storage_2d<rgba16float, write>;
@group(0) @binding(3) var<storage, read> guide: array<f32>; // mean 1, the column's own unit

// The grid stops at radius 1, so whatever dust is left goes over these radii.
const RIM_FROM: f32 = 0.92;
const RIM_TO: f32 = 1.03;

// The column's square is kept in 16 bits downstream (dustMapColumnBake), so a raised one is held.
const DUST_CEILING: f32 = 200.0;

fn guideCell(col: i32, row: i32) -> f32 {
  let width = i32(settings.guideAz);
  let held = clamp(row, 0, i32(settings.guideRings) - 1);
  return guide[held * width + (col + width) % width];
}

// The guide, bilinear, at a column position (cells of the column).
fn guideAt(spot: vec2<f32>, size: vec2<u32>) -> f32 {
  let cells = vec2<f32>(f32(settings.guideAz), f32(settings.guideRings));
  let coarse = spot * cells / vec2<f32>(size) - 0.5;
  let base = vec2<i32>(floor(coarse));
  let frac = coarse - floor(coarse);
  return mix(
    mix(guideCell(base.x, base.y), guideCell(base.x + 1, base.y), frac.x),
    mix(guideCell(base.x, base.y + 1), guideCell(base.x + 1, base.y + 1), frac.x),
    frac.y,
  );
}

// The column has the map's size; only its radii differ.
fn dustAt(texel: vec2<u32>, size: vec2<u32>) -> f32 {
  let ringAt = settings.ringStart + settings.ringStep * (f32(texel.y) + 0.5) - 0.5;
  let held = clamp(ringAt, 0.0, f32(size.y - 1u));
  let low = u32(held);
  let high = min(low + 1u, size.y - 1u);
  var value = mix(column[low * size.x + texel.x], column[high * size.x + texel.x], held - f32(low));
  // Both branches are skipped at 1: the untouched column, to the bit.
  if (settings.detail != 1.0) {
    let base = guideAt(vec2<f32>(f32(texel.x), held) + 0.5, size);
    let ratio = max(value / max(base, 1e-6), 1e-4);
    value = min(base * pow(ratio, settings.detail), DUST_CEILING);
  }
  // The column bake divides by the map's mean, so neither power changes the amount of dust.
  if (settings.contrast != 1.0) {
    value = min(pow(max(value, 1e-6), settings.contrast), DUST_CEILING);
  }
  let radius = exp(settings.span * ((ringAt + 0.5) / f32(size.y) - 1.0));
  let past = max(radius - settings.endFrom, 0.0);
  // discEndWeight.ts is this for the light.
  let exponent = past / settings.endScale + (past * past) / (settings.endFall * settings.endFall);
  return value * exp(-exponent / settings.scaleRatio) * (1.0 - smoothstep(RIM_FROM, RIM_TO, radius));
}

@compute @workgroup_size(8, 8)
fn cs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let size = textureDimensions(outMap);
  if (any(gid.xy >= size)) { return; }
  let dust = dustAt(gid.xy, size);
  textureStore(outMap, vec2<i32>(gid.xy), vec4<f32>(sqrt(dust), 0.0, 0.0, dust));
}
