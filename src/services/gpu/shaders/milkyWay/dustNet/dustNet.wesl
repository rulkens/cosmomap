// milkyWay/dustNet/dustNet.wesl — the trained refiner: one x2 step of a log-polar dust column.
// Per step: logColumn, contrast, inputs, six 3x3 convolutions (8 > 24 x5 > 4 channels), refine.
// Every 2x2 of children keeps its parent's area-weighted mean. Azimuth wraps, rings clamp.
// Mirrors the network as trained offline: the weights file's layout is this shader's read order.

struct DustNetParams {
  size: vec2<u32>,      // coarse cells: azimuths, rings
  firstRow: u32,        // the dispatched band's first ring
  weightBase: u32,      // this layer's first vec4 in `weights`
  seed: u32,
  span: f32,            // -ln(inner radius), outer radius = 1
  radiusKpc: f32,       // of radius 1
}

@group(0) @binding(0) var<uniform> params: DustNetParams;
@group(0) @binding(1) var<storage, read> weights: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> coarse: array<f32>;
@group(0) @binding(3) var<storage, read> src: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> dst: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> fine: array<f32>;

const TAU: f32 = 6.283185307;
const PC_MIN: f32 = 20.0;

fn cell(col: i32, row: i32) -> u32 {
  let width = i32(params.size.x);
  return u32(clamp(row, 0, i32(params.size.y) - 1) * width + (col + width) % width);
}

fn ringOf(gid: vec3<u32>) -> vec2<u32> {
  return vec2<u32>(gid.x, gid.y + params.firstRow);
}

@compute @workgroup_size(8, 8)
fn logColumn(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  var sum = 0.0;
  for (var offsetRow = -4; offsetRow <= 4; offsetRow++) {
    for (var index = -4; index <= 4; index++) { sum += coarse[cell(col + index, row + offsetRow)]; }
  }
  let index = texel.y * params.size.x + texel.x;
  dst[index] = vec4<f32>(log(coarse[index] + 0.02 * sum / 81.0 + 1e-6), 0.0, 0.0, 0.0);
}

@compute @workgroup_size(8, 8)
fn contrast(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  var sum = 0.0;
  for (var offsetRow = -4; offsetRow <= 4; offsetRow++) {
    for (var index = -4; index <= 4; index++) { sum += src[cell(col + index, row + offsetRow)].x; }
  }
  let index = texel.y * params.size.x + texel.x;
  dst[index] = vec4<f32>(clamp(src[index].x - sum / 81.0, -4.0, 4.0), 0.0, 0.0, 0.0);
}

fn pcg(value: u32) -> u32 {
  let state = value * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

// Four unit Gaussians per coarse cell, keyed by the fine ring count so each step draws its own.
fn noise(col: u32, row: u32) -> vec4<f32> {
  let key = pcg(pcg(pcg(pcg(params.seed) + 2u * params.size.y) + col) + row);
  var out: vec4<f32>;
  for (var lane = 0u; lane < 4u; lane++) {
    let draw1 = (f32(pcg(key + 2u * lane) >> 8u) + 0.5) / 16777216.0;
    let draw2 = f32(pcg(key + 2u * lane + 1u) >> 8u) / 16777216.0;
    out[lane] = sqrt(-2.0 * log(draw1)) * cos(TAU * draw2);
  }
  return out;
}

// Eight channels a cell: the contrast, its structure tensor's orientation, the cell size, noise.
@compute @workgroup_size(8, 8)
fn inputs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  let index = texel.y * params.size.x + texel.x;
  // Ring step over azimuth step, the same at every level of the pyramid.
  let aspect = params.span * f32(params.size.x) / (f32(params.size.y) * TAU);
  var tensor = vec3<f32>(0.0);
  for (var offsetRow = -2; offsetRow <= 2; offsetRow++) {
    let row = clamp(row + offsetRow, 0, i32(params.size.y) - 1);
    for (var offsetCol = -2; offsetCol <= 2; offsetCol++) {
      let slopeCol = (src[cell(col + offsetCol + 1, row)].x - src[cell(col + offsetCol - 1, row)].x) / 2.0;
      let slopeRow = (src[cell(col + offsetCol, row + 1)].x - src[cell(col + offsetCol, row - 1)].x) / 2.0 / aspect;
      tensor += vec3<f32>(slopeCol * slopeCol, slopeCol * slopeRow, slopeRow * slopeRow);
    }
  }
  tensor /= 25.0;
  let trace = tensor.x + tensor.z + 0.02;
  // Size of a fine cell in parsec, at the even child's ring.
  let rings = 2.0 * f32(params.size.y);
  let radius = exp(-params.span * (1.0 - (f32(2u * texel.y) + 0.5) / rings));
  let parsec = radius * params.radiusKpc * 1000.0 * sqrt(TAU / (2.0 * f32(params.size.x)) * params.span / rings);
  let scale = (log2(max(parsec, PC_MIN)) - 6.0) / 3.0;
  dst[2u * index] = vec4<f32>(src[index].x, (tensor.x - tensor.z) / trace, 2.0 * tensor.y / trace, scale);
  dst[2u * index + 1u] = noise(texel.x, texel.y);
}

fn mat(texel: u32) -> mat4x4<f32> {
  return mat4x4<f32>(weights[texel], weights[texel + 1u], weights[texel + 2u], weights[texel + 3u]);
}

// One output group from the six input groups of one tap.
fn row6(texel: u32, in0: vec4<f32>, in1: vec4<f32>, in2: vec4<f32>, in3: vec4<f32>, in4: vec4<f32>, in5: vec4<f32>) -> vec4<f32> {
  return mat(texel) * in0 + mat(texel + 4u) * in1 + mat(texel + 8u) * in2 + mat(texel + 12u) * in3 + mat(texel + 16u) * in4 + mat(texel + 20u) * in5;
}

fn leaky(value: vec4<f32>) -> vec4<f32> {
  return max(value, 0.2 * value);
}

@compute @workgroup_size(8, 8)
fn convIn(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  let base = params.weightBase;
  var out0 = weights[base]; var out1 = weights[base + 1u]; var out2 = weights[base + 2u];
  var out3 = weights[base + 3u]; var out4 = weights[base + 4u]; var out5 = weights[base + 5u];
  var weightAt = base + 6u;
  for (var tap = 0; tap < 9; tap++) {
    let source = 2u * cell(col + tap % 3 - 1, row + tap / 3 - 1);
    let in0 = src[source]; let in1 = src[source + 1u];
    out0 += mat(weightAt) * in0 + mat(weightAt + 4u) * in1;
    out1 += mat(weightAt + 8u) * in0 + mat(weightAt + 12u) * in1;
    out2 += mat(weightAt + 16u) * in0 + mat(weightAt + 20u) * in1;
    out3 += mat(weightAt + 24u) * in0 + mat(weightAt + 28u) * in1;
    out4 += mat(weightAt + 32u) * in0 + mat(weightAt + 36u) * in1;
    out5 += mat(weightAt + 40u) * in0 + mat(weightAt + 44u) * in1;
    weightAt += 48u;
  }
  let index = 6u * (texel.y * params.size.x + texel.x);
  dst[index] = leaky(out0); dst[index + 1u] = leaky(out1); dst[index + 2u] = leaky(out2);
  dst[index + 3u] = leaky(out3); dst[index + 4u] = leaky(out4); dst[index + 5u] = leaky(out5);
}

@compute @workgroup_size(8, 8)
fn convHidden(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  let base = params.weightBase;
  var out0 = weights[base]; var out1 = weights[base + 1u]; var out2 = weights[base + 2u];
  var out3 = weights[base + 3u]; var out4 = weights[base + 4u]; var out5 = weights[base + 5u];
  var weightAt = base + 6u;
  for (var tap = 0; tap < 9; tap++) {
    let source = 6u * cell(col + tap % 3 - 1, row + tap / 3 - 1);
    let in0 = src[source]; let in1 = src[source + 1u]; let in2 = src[source + 2u];
    let in3 = src[source + 3u]; let in4 = src[source + 4u]; let in5 = src[source + 5u];
    out0 += row6(weightAt, in0, in1, in2, in3, in4, in5);
    out1 += row6(weightAt + 24u, in0, in1, in2, in3, in4, in5);
    out2 += row6(weightAt + 48u, in0, in1, in2, in3, in4, in5);
    out3 += row6(weightAt + 72u, in0, in1, in2, in3, in4, in5);
    out4 += row6(weightAt + 96u, in0, in1, in2, in3, in4, in5);
    out5 += row6(weightAt + 120u, in0, in1, in2, in3, in4, in5);
    weightAt += 144u;
  }
  let index = 6u * (texel.y * params.size.x + texel.x);
  dst[index] = leaky(out0); dst[index + 1u] = leaky(out1); dst[index + 2u] = leaky(out2);
  dst[index + 3u] = leaky(out3); dst[index + 4u] = leaky(out4); dst[index + 5u] = leaky(out5);
}

@compute @workgroup_size(8, 8)
fn convOut(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  var out = weights[params.weightBase];
  var weightAt = params.weightBase + 1u;
  for (var tap = 0; tap < 9; tap++) {
    let source = 6u * cell(col + tap % 3 - 1, row + tap / 3 - 1);
    out += row6(weightAt, src[source], src[source + 1u], src[source + 2u], src[source + 3u], src[source + 4u], src[source + 5u]);
    weightAt += 24u;
  }
  dst[texel.y * params.size.x + texel.x] = out;
}

// Splits each coarse cell into four: the network's logits bend a bilinear base, then the four
// are rescaled so their area-weighted mean is the parent exactly.
@compute @workgroup_size(8, 8)
fn refine(@builtin(global_invocation_id) gid: vec3<u32>) {
  let texel = ringOf(gid);
  if (any(texel >= params.size)) { return; }
  let col = i32(texel.x); let row = i32(texel.y);
  let index = texel.y * params.size.x + texel.x;
  let parent = coarse[index];
  // Area of the outer child row over the inner one.
  let area = exp(params.span / f32(params.size.y));
  let logits = src[index];
  var child: array<f32, 4>;
  var top = -1e30;
  for (var quad = 0u; quad < 4u; quad++) {
    let nextCol = col + select(-1, 1, (quad & 1u) == 1u);
    let nextRow = row + select(-1, 1, quad >= 2u);
    let near = mix(parent, coarse[cell(nextCol, row)], 0.25);
    let far = mix(coarse[cell(col, nextRow)], coarse[cell(nextCol, nextRow)], 0.25);
    child[quad] = log(mix(near, far, 0.25) + 0.02 * parent + 1e-8) + 3.0 * tanh(logits[quad] / 3.0);
    top = max(top, child[quad]);
  }
  var sum = 0.0;
  for (var quad = 0u; quad < 4u; quad++) {
    child[quad] = exp(child[quad] - top);
    sum += child[quad] * select(1.0, area, quad >= 2u);
  }
  let gain = parent * 2.0 * (1.0 + area) / sum;
  for (var quad = 0u; quad < 4u; quad++) {
    fine[(2u * texel.y + (quad >> 1u)) * 2u * params.size.x + 2u * texel.x + (quad & 1u)] = gain * child[quad];
  }
}
