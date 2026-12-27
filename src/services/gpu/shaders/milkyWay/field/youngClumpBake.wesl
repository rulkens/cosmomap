// The young clumping's two textures from the CPU's field (youngClumpField): the
// column table (the field's mean along every ray slope of the star block's
// table, laid out as that table is) and its mips, then each texture levelled and
// stored as fourth roots. `youngClump.wesl` reads them.

import package::milkyWay::field::stars::youngClump::SIDE;
import package::milkyWay::field::stars::youngClump::DEPTH;
import package::milkyWay::field::stars::youngClump::SLOPES;
import package::milkyWay::field::stars::youngClump::STEP;

struct YoungClumpBakeParams {
  // Texels a side and planes: of what 'halve' writes, of what is levelled.
  side: u32,
  planes: u32,
  // The column of slopes under work.
  column: u32,
  range: f32,
  // Copied in from 'total'.
  mean: f32,
}

@group(0) @binding(0) var<uniform> params: YoungClumpBakeParams;
@group(0) @binding(1) var<storage, read> src: array<f32>;
@group(0) @binding(2) var<storage, read_write> dst: array<f32>;
// What each height plane counts for in a column.
@group(0) @binding(3) var<storage, read> weights: array<f32>;
// Four texels a word, rows padded to 256 bytes for the copy.
@group(0) @binding(4) var<storage, read_write> stored: array<u32>;

const ROW_WORDS: u32 = 64u;

// 'from' and the texel after it, a plane's row or column repeating: 'at' read
// 'shift' texels further along.
fn shifted(texel: u32, shift: f32) -> vec3<f32> {
  let whole = floor(shift);
  let near = bitcast<u32>(i32(texel) + i32(whole));
  let wrap = u32(SIDE) - 1u;
  return vec3<f32>(f32(near & wrap), f32((near + 1u) & wrap), shift - whole);
}

fn heightOf(plane: u32) -> f32 {
  return f32(plane) - 0.5 * (DEPTH - 1.0);
}

fn slopeOf(index: u32) -> f32 {
  return (f32(index) - 0.5 * (SLOPES - 1.0)) * STEP;
}

// Every plane weighed and sheared along x by one column's slope.
@compute @workgroup_size(8, 8)
fn shiftAlong(@builtin(global_invocation_id) cell: vec3<u32>) {
  let side = u32(SIDE);
  let row = (cell.z * side + cell.y) * side;
  let taken = shifted(cell.x, slopeOf(params.column) * heightOf(cell.z));
  dst[row + cell.x] = mix(src[row + u32(taken.x)], src[row + u32(taken.y)], taken.z) * weights[cell.z];
}

// Those planes summed, sheared along y by each row's slope.
@compute @workgroup_size(8, 8)
fn shiftDown(@builtin(global_invocation_id) cell: vec3<u32>) {
  let side = u32(SIDE);
  let slope = slopeOf(cell.z);
  var sum = 0.0;
  for (var plane = 0u; plane < u32(DEPTH); plane++) {
    let taken = shifted(cell.y, slope * heightOf(plane));
    let base = plane * side * side + cell.x;
    sum += mix(src[base + u32(taken.x) * side], src[base + u32(taken.y) * side], taken.z);
  }
  dst[((cell.z * u32(SLOPES) + params.column) * side + cell.y) * side + cell.x] = sum;
}

// Half the plan and half the columns of slopes, each texel the mean of the eight
// it covers.
@compute @workgroup_size(8, 8)
fn halve(@builtin(global_invocation_id) cell: vec3<u32>) {
  let side = params.side;
  let columns = params.planes / u32(SLOPES);
  let plane = (cell.z / columns) * columns * 2u + (cell.z % columns) * 2u;
  var sum = 0.0;
  for (var corner = 0u; corner < 8u; corner++) {
    let source = vec3<u32>(cell.x * 2u + (corner & 1u), cell.y * 2u + ((corner >> 1u) & 1u), plane + (corner >> 2u));
    sum += src[(source.z * side * 2u + source.y) * side * 2u + source.x];
  }
  dst[(cell.z * side + cell.y) * side + cell.x] = sum / 8.0;
}

// The stored code of a value, 0 to 255: the fourth root keeps both the faint
// ground and the long tail.
fn codeOf(value: f32) -> f32 {
  return floor(255.0 * sqrt(sqrt(min(1.0, value / params.range))) + 0.5);
}

// The sampler filters the root and the shader raises the result, which reads a
// sharp knot faint: each plane's mean of such reads, four to a texel.
@compute @workgroup_size(1)
fn sumPlanes(@builtin(global_invocation_id) cell: vec3<u32>) {
  let side = params.side;
  let base = cell.x * side * side;
  var planeSum = 0.0;
  for (var down = 0u; down < side; down++) {
    let row = base + down * side;
    let next = base + ((down + 1u) % side) * side;
    // The four stored texels round a read: left and right, this row and the next.
    var here = codeOf(src[row]);
    var below = codeOf(src[next]);
    var line = 0.0;
    for (var across = 0u; across < side; across++) {
      let beside = (across + 1u) % side;
      let right = codeOf(src[row + beside]);
      let diagonal = codeOf(src[next + beside]);
      for (var quarter = 0u; quarter < 4u; quarter++) {
        let part = vec2<f32>(f32(quarter & 1u), f32(quarter >> 1u)) * 0.5 + 0.25;
        let low = here + (right - here) * part.x;
        let taken = (low + (below + (diagonal - below) * part.x - low) * part.y) / 255.0;
        let squared = taken * taken;
        line += squared * squared;
      }
      here = right;
      below = diagonal;
    }
    planeSum += line;
  }
  dst[cell.x] = planeSum / f32(side * side * 4u);
}

// The whole texture's mean read, as a factor.
@compute @workgroup_size(1)
fn total() {
  var sum = 0.0;
  for (var plane = 0u; plane < params.planes; plane++) {
    sum += src[plane];
  }
  dst[0] = sum / f32(params.planes) * params.range;
}

// Stored raised by what filtering loses, so that the factor read keeps its mean of 1.
@compute @workgroup_size(8, 8)
fn encode(@builtin(global_invocation_id) cell: vec3<u32>) {
  let side = params.side;
  if (cell.x >= side / 4u) {
    return;
  }
  let first = (cell.z * side + cell.y) * side + cell.x * 4u;
  var word = 0u;
  for (var byte = 0u; byte < 4u; byte++) {
    word |= u32(codeOf(src[first + byte] / params.mean)) << (8u * byte);
  }
  stored[(cell.z * side + cell.y) * ROW_WORDS + cell.x] = word;
}
