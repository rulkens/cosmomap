// milkyWay/dustPatches/flow.wesl — the flow the patches are laid along: the arm's direction near an
// arm, away from one the spiral of the arms' median pitch (tools/galaxy-dust/patches/synth.py's
// `geometry_of`). In order: `flowOffsets`, `flowMedian`, `flowTarget`, a blur, `flowBend`.

import package::milkyWay::dustPatches::mapsParams::MapsParams;
import package::milkyWay::dustPatches::mapsParams::Painted;
import package::milkyWay::dustPatches::mapsParams::placeOf;
import package::milkyWay::dustPatches::mapsParams::isOffDisc;
import package::milkyWay::dustPatches::target::Target;

const PI: f32 = 3.14159265;
// Offsets are counted in steps of 0.1 / 64 rad; the last element holds the median's bits.
const FLOW_BINS: u32 = 2016u;
const BIN_WIDTH: f32 = 0.0015625;
// Flow direction is not bent tighter than a 2.5 kpc radius, per cell.
const SHARPEST: f32 = 0.04;

@group(0) @binding(0) var<uniform> params: MapsParams;
@group(0) @binding(1) var<storage, read> picture: array<Painted>;
@group(0) @binding(2) var<storage, read_write> offsets: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> targets: array<Target>;
@group(0) @binding(4) var<storage, read_write> directions: array<vec4f>;  // cos, sin of twice it
@group(0) @binding(5) var<storage, read> smoothed: array<vec4f>;

@compute @workgroup_size(8, 8)
fn flowOffsets(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let cell = picture[invocation.y * params.side + invocation.x];
  let point = placeOf(invocation.xy, params.side);
  if (isOffDisc(cell) || abs(cell.dist) >= 0.25 || length(point) <= 0.1) {
    return;
  }
  let turn = (0.5 * atan2(cell.s2, cell.c2) - atan2(point.y, point.x)) / PI;
  atomicAdd(&offsets[min(u32(fract(turn) * PI / BIN_WIDTH), FLOW_BINS - 1u)], 1u);
}

// The offset that `rank` others lie below.
fn ranked(rank: u32) -> f32 {
  var below = 0u;
  for (var bin = 0u; bin < FLOW_BINS; bin++) {
    below += atomicLoad(&offsets[bin]);
    if (below > rank) {
      return (f32(bin) + 0.5) * BIN_WIDTH;
    }
  }
  return 0.0;
}

// In steps of 0.1: an added arm shifts the median a hair, and every block between the arms is chosen
// by it.
@compute @workgroup_size(1)
fn flowMedian() {
  var count = 0u;
  for (var bin = 0u; bin < FLOW_BINS; bin++) {
    count += atomicLoad(&offsets[bin]);
  }
  var median = PI / 2.0 + 0.3;
  if (count > 0u) {
    median = floor((ranked((count - 1u) / 2u) + ranked(count / 2u)) * 5.0 + 0.5) / 10.0;
  }
  atomicStore(&offsets[FLOW_BINS], bitcast<u32>(median));
}

@compute @workgroup_size(8, 8)
fn flowTarget(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let cell = picture[index];
  let point = placeOf(invocation.xy, params.side);
  let median = bitcast<f32>(atomicLoad(&offsets[FLOW_BINS]));
  // off the disc: no arm near, and the radius goes on
  var dist = 1.0;
  var lnr = log(length(point) * params.radiusKpc);
  if (!isOffDisc(cell)) {
    dist = cell.dist;
    lnr = cell.lnr * 3.0;
  }
  let arm = exp(-(dist / 0.4) * (dist / 0.4));
  let spiral = 2.0 * (atan2(point.y, point.x) + median);
  let cosTwice = arm * cell.c2 + (1.0 - arm) * cos(spiral);
  let sinTwice = arm * cell.s2 + (1.0 - arm) * sin(spiral);
  let angle = 0.5 * atan2(sinTwice, cosTwice);
  targets[index] = Target(cosTwice, sinTwice, dist, lnr, angle, 0.0, select(0.0, 1.0, median > PI / 2.0), 0.0);
  directions[index] = vec4f(cos(2.0 * angle), sin(2.0 * angle), 0.0, 0.0);
}

// Curvature (per cell) of the flow, from its smoothed direction.
@compute @workgroup_size(8, 8)
fn flowBend(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let here = vec2i(invocation.xy);
  let last = vec2i(i32(params.side) - 1);
  let stride = vec2i(1, i32(params.side));
  let left = max(here - vec2i(1, 0), vec2i(0));
  let right = min(here + vec2i(1, 0), last);
  let up = max(here - vec2i(0, 1), vec2i(0));
  let down = min(here + vec2i(0, 1), last);
  let direction = smoothed[index].xy;
  let norm = max(dot(direction, direction), 0.2);
  let byX = (smoothed[dot(right, stride)].xy - smoothed[dot(left, stride)].xy) / f32(max(right.x - left.x, 1));
  let byY = (smoothed[dot(down, stride)].xy - smoothed[dot(up, stride)].xy) / f32(max(down.y - up.y, 1));
  let along = direction.x * byX.y - direction.y * byX.x;
  let across = direction.x * byY.y - direction.y * byY.x;
  let angle = targets[index].angle;
  let bend = 0.5 * (along * cos(angle) + across * sin(angle)) / norm;
  targets[index].bend = clamp(bend, -SHARPEST, SHARPEST);
}
