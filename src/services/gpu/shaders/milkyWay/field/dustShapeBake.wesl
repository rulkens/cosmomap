// milkyWay/field/dustShapeBake.wesl — where the dust layer sits vertically: a
// volume over the column square holding, per column, the cumulative fraction of
// its dust below each height (0 at -SPAN, 1 at +SPAN about the warped mid-plane),
// stored as dustShapeCode.wesl says: one read spans a height step and the mips
// average across the plane only.
// Recipe: docs/research/galaxy-dust-structure.md section 5. Its heights scale by
// H / 125, the mid-plane offset aside; the noise is read at real parsecs, so clouds keep their size however
// thick the layer is. The one producer of S.

import package::milkyWay::field::dustNoise::noise;
import package::milkyWay::field::dustShapeCode::layerShort;

struct DustShape {
  rMax: f32,
  // sech^2 reference height H, world units.
  height: f32,
  // Real parsecs per world unit.
  pcPerUnit: f32,
  // Share of the recipe's cloudiness: 0 lays every column down the same smooth
  // way, for a measured dust map that must not gain structure it did not show.
  clumping: f32,
}

// Half the vertical span, recipe pc, and the levels across it.
const SPAN: f32 = 512.0;
const LEVELS: u32 = 33u;
const LAYERS: u32 = 32u;
// Gives the mid-plane offset a standard deviation of 22 real pc, the CO layer's
// inside the solar circle (research note section 2).
const OFFSET_AMPLITUDE: f32 = 37.0;
// How much of noise 'size' across columns 'spacing' apart they can hold: what they
// cannot fades to its mean instead of aliasing. Levels get no such fade: without
// vertical structure every column draws as a streak.
fn resolved(size: f32, spacing: f32) -> f32 {
  return smoothstep(0.4, 1.0, size / spacing);
}

// A fixed tilt, so lattice planes are not horizontal.
const TILT = mat3x3<f32>(0.36, -0.8, 0.48, 0.48, 0.6, 0.64, -0.8, 0.0, 0.6);

@group(0) @binding(0) var<uniform> shape: DustShape;
@group(0) @binding(1) var columnTex: texture_2d<f32>; // r = mean column
@group(0) @binding(2) var smp: sampler;
@group(0) @binding(3) var<storage, read_write> packed: array<u32>; // a texel to a word
@group(0) @binding(4) var finer: texture_2d_array<f32>; // the mip above

@compute @workgroup_size(8, 8)
fn cs(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(num_workgroups) groups: vec3<u32>,
) {
  let dims = vec2<u32>(textureDimensions(columnTex));
  // Columns per side of the volume: the dispatch covers it exactly.
  let cells = vec2<u32>(groups.y * 8u);
  if (gid.x >= cells.x / 4u || gid.y >= cells.y) {
    return;
  }
  // Real pc per recipe pc of height.
  let stretch = shape.height * shape.pcPerUnit / 125.0;
  let cell = 2.0 * shape.rMax / f32(cells.x);
  // What the columns can resolve, in real pc.
  let across = cell * shape.pcPerUnit;
  let offsetKeep = vec2<f32>(0.7 * resolved(500.0, across), 0.3 * resolved(167.0, across)) * shape.clumping;
  let thicknessKeep = resolved(100.0, across) * shape.clumping;
  let lumpKeep = resolved(128.0, across) * shape.clumping;
  let texel = 2.0 * shape.rMax / f32(dims.x);
  // The column over this cell, against the ~1 kpc around it.
  let nearLod = log2(cell / texel);
  let wideLod = log2(1000.0 / shape.pcPerUnit / texel);

  var fraction: array<vec4<f32>, LEVELS>;
  for (var lane = 0u; lane < 4u; lane++) {
    let index = vec2<u32>(gid.x * 4u + lane, gid.y);
    let world = (vec2<f32>(index) + 0.5) * cell - vec2<f32>(shape.rMax);
    let uv = (vec2<f32>(index) + 0.5) / vec2<f32>(cells);
    let local = textureSampleLevel(columnTex, smp, uv, nearLod).r;
    let wide = textureSampleLevel(columnTex, smp, uv, wideLod).r;
    let excess = log(max(local / max(wide, 1e-4), 0.02));
    let plan = world * shape.pcPerUnit;

    // In real pc whatever the thickness: over 'stretch', which the levels scale by.
    let offset = OFFSET_AMPLITUDE / stretch * (offsetKeep.x * noise(vec3<f32>(plan / 500.0, 0.5), 1u) + offsetKeep.y * noise(vec3<f32>(plan / 167.0, 0.5), 2u));
    let thickness = clamp(110.0 * exp(-0.6 * excess * shape.clumping + 1.2 * thicknessKeep * noise(vec3<f32>(plan / 100.0, 0.5), 3u)), 16.0, 300.0);

    var total = 0.0;
    fraction[0][lane] = 0.0;
    for (var level = 1u; level < LEVELS; level++) {
      let height = -SPAN + (f32(level) - 0.5) * (2.0 * SPAN / f32(LEVELS - 1u));
      let point = vec3<f32>(plan.x, plan.y, height * stretch);
      let warp = vec3<f32>(noise(point / 192.0, 70u), noise(point / 192.0, 71u), noise(point / 192.0, 72u));
      let lump = lumpKeep * noise((TILT * (point + 60.0 * warp)) / vec3<f32>(128.0, 128.0, 96.0), 40u);
      let scaled = clamp((height - offset) / thickness, -30.0, 30.0);
      let sech = 1.0 / cosh(scaled);
      // To zero at the span: a column thick enough to still hold dust there (sech^2
      // is 0.12 at 300 pc) would end it in a step. Cubed, so the end has no curvature
      // either: squared, a grazing ray still drew a faint line there.
      let rim = 1.0 - (height / SPAN) * (height / SPAN);
      total += sech * sech * exp(1.2 * lump) * rim * rim * rim;
      fraction[level][lane] = total;
    }
    for (var level = 1u; level < LEVELS; level++) {
      fraction[level][lane] /= max(total, 1e-20);
    }
  }
  // Rows are padded to the copy's 256-byte minimum.
  let stride = max(cells.x, 64u);
  for (var layer = 0u; layer < LAYERS; layer++) {
    let row = (layer * cells.y + gid.y) * stride + gid.x * 4u;
    let low = fraction[layer] - layerShort(layer);
    let high = fraction[layer + 1u] - layerShort(layer);
    for (var lane = 0u; lane < 4u; lane++) {
      packed[row + lane] = pack2x16float(vec2<f32>(low[lane], high[lane]));
    }
  }
}

// One mip: the children's fractions weighted by their dust, so a wide cell holds
// the profile of its mean density, and the column's mean is untouched.
@compute @workgroup_size(8, 8)
fn csMip(@builtin(global_invocation_id) gid: vec3<u32>) {
  let cells = textureDimensions(finer).x / 2u;
  if (gid.x >= cells / 2u || gid.y >= cells) {
    return;
  }
  let childLod = log2(f32(textureDimensions(columnTex).x) / f32(cells * 2u));
  var weights: array<vec4<f32>, 2>;
  for (var texel = 0u; texel < 2u; texel++) {
    let corner = vec2<u32>(gid.x * 2u + texel, gid.y) * 2u;
    var sum = 0.0;
    for (var child = 0u; child < 4u; child++) {
      let cellAt = corner + vec2<u32>(child & 1u, child >> 1u);
      let uv = (vec2<f32>(cellAt) + 0.5) / f32(cells * 2u);
      weights[texel][child] = textureSampleLevel(columnTex, smp, uv, childLod).r + 1e-6;
      sum += weights[texel][child];
    }
    weights[texel] /= sum;
  }
  let stride = max(cells, 64u);
  for (var layer = 0u; layer < LAYERS; layer++) {
    var pair: array<vec2<f32>, 2>;
    for (var texel = 0u; texel < 2u; texel++) {
      let corner = vec2<u32>(gid.x * 2u + texel, gid.y) * 2u;
      pair[texel] = vec2<f32>(0.0);
      for (var child = 0u; child < 4u; child++) {
        let cellAt = corner + vec2<u32>(child & 1u, child >> 1u);
        pair[texel] += weights[texel][child] * textureLoad(finer, cellAt, layer, 0).rg;
      }
    }
    let row = (layer * cells + gid.y) * stride + gid.x * 2u;
    packed[row] = pack2x16float(pair[0]);
    packed[row + 1u] = pack2x16float(pair[1]);
  }
}
