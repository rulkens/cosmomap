// milkyWay/dustPatches/light.wesl — the painted picture says how much light where, down to about
// 1.5 kpc; the copied detail shapes what is finer (light.py's `compose`). Young and old are in the
// picture's painted units, colour is g-r about the galaxy's own. In order: `lightSource` and a blur;
// `meanTerms` + ringSums, `meanSolve`; `lightShape`; hold.wesl twice each; `lightTake`; then thrice
// `colourTerms` + ringSums, `colourSolve`, `colourApply`.

import package::milkyWay::dustPatches::mapsParams::MapsParams;
import package::milkyWay::dustPatches::mapsParams::Painted;
import package::milkyWay::dustPatches::mapsParams::placeOf;
import package::milkyWay::dustPatches::curves::gridPlace;
import package::milkyWay::dustPatches::tables::TABLE_MEAN;
import package::milkyWay::dustPatches::tables::TABLE_COLOUR;

const HELD_WIDTHS: f32 = 0.3;
const DISC: f32 = 0.995;
// Young light between the arms, of the ring's mean, so that sparse clusters have where to sit.
const BETWEEN: f32 = 0.15;
// Share of the old light's copied contrast between the arms: more reads as mottling.
const OLD_BETWEEN: f32 = 0.35;
// g-r about the galaxy's own light-weighted g-r by r / R (six rings of .15), on the arms and off
// them: means of the seven measured galaxies the patches come from.
const ARM_COLOUR = array<f32, 6>(0.104, -0.024, -0.06, -0.08, -0.076, -0.047);
const BETWEEN_COLOUR = array<f32, 6>(0.121, 0.026, -0.014, -0.035, -0.037, -0.022);

@group(0) @binding(0) var<uniform> params: MapsParams;
@group(0) @binding(1) var<storage, read> picture: array<Painted>;
@group(0) @binding(2) var<storage, read> detail: array<vec4f>;    // pattern, young, old, colour
@group(0) @binding(3) var<storage, read> smoothed: array<vec4f>;  // young, old, colour, the disc
@group(0) @binding(4) var<storage, read> totals: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> source: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> tables: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> terms: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> bins: array<u32>;
@group(0) @binding(9) var<storage, read_write> held: array<vec4f>;     // hold.wesl's, young
@group(0) @binding(10) var<storage, read_write> heldOld: array<vec4f>;  // and old
@group(0) @binding(11) var<storage, read_write> channels: array<vec4f>;  // dust, young, old, colour

fn radiusOf(coord: vec2u) -> f32 {
  return length(placeOf(coord, params.side));
}

fn inside(coord: vec2u) -> bool {
  return radiusOf(coord) < DISC;
}

// How much of a cell is arm.
fn armAt(coord: vec2u) -> f32 {
  var widths = 1.0;
  if (inside(coord)) {
    widths = picture[coord.y * params.side + coord.x].dist;
  }
  let share = widths / HELD_WIDTHS;
  return exp(-share * share);
}

// Young and old as painted, out of their square-root codes.
fn paintedLight(index: u32) -> vec2f {
  let code = vec2f(picture[index].young, picture[index].old);
  return max(code * code - 1e-4, vec2f(0.0));
}

@compute @workgroup_size(8, 8)
fn lightSource(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  var out = vec4f(0.0);
  if (inside(invocation.xy)) {
    out = vec4f(paintedLight(index), picture[index].colour / 1.5, 1.0);
  }
  source[index] = out;
}

@compute @workgroup_size(8, 8)
fn meanTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  var painted = vec2f(0.0);
  if (inside(invocation.xy)) {
    painted = paintedLight(index);
  }
  terms[index] = vec4f(painted, 1.0, 0.0);
  // the square's corners count in the outermost ring
  bins[index] = min(u32(radiusOf(invocation.xy) * 20.0), 19u);
}

@compute @workgroup_size(20)
fn meanSolve(@builtin(global_invocation_id) invocation: vec3u) {
  let sum = totals[invocation.x];
  tables[TABLE_MEAN + invocation.x] = vec4f(sum.xy / max(sum.z, 1.0), 0.0, 0.0);
}

@compute @workgroup_size(8, 8)
fn lightShape(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusOf(invocation.xy);
  let arm = armAt(invocation.xy);
  var light = vec2f(0.0);
  var painted = vec2f(0.0);
  if (inside(invocation.xy)) {
    painted = paintedLight(index);
    let place = gridPlace(radius * 20.0 - 0.5, 20u);
    let ring = TABLE_MEAN + u32(place.x);
    let mean = mix(tables[ring].xy, tables[ring + 1u].xy, place.y);
    // the share of the copied contrast that shows: all of young's, less of old's off the arms
    let share = vec2f(1.0, mix(OLD_BETWEEN, 1.0, arm));
    let fine = max(detail[index].yz, vec2f(0.0));
    light = max(smoothed[index].xy, vec2f(BETWEEN, 0.0) * mean) * (1.0 + share * (fine - 1.0));
  }
  held[index] = vec4f(light.x, painted.x, radius, arm);
  heldOld[index] = vec4f(light.y, painted.y, radius, arm);
}

@compute @workgroup_size(8, 8)
fn lightTake(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  var light = vec2f(0.0);
  if (inside(invocation.xy)) {
    light = vec2f(held[index].x, heldOld[index].x);
  }
  let said = smoothed[index].z / max(smoothed[index].w, 1e-6);
  channels[index] = vec4f(channels[index].x, light, said + detail[index].w);
}

@compute @workgroup_size(8, 8)
fn colourTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusOf(invocation.xy);
  let arm = armAt(invocation.xy);
  let old = channels[index].z;
  let colour = channels[index].w;
  terms[index] = vec4f(arm * old * colour, arm * old, (1.0 - arm) * old * colour, (1.0 - arm) * old);
  bins[index] = select(~0u, u32(radius / 0.15), radius < 0.9);
}

@compute @workgroup_size(6)
fn colourSolve(@builtin(global_invocation_id) invocation: vec3u) {
  let ring = invocation.x;
  let sum = totals[ring];
  var onArm = ARM_COLOUR;
  var between = BETWEEN_COLOUR;
  var shift = vec4f(0.0);
  if (sum.y > 0.0) {
    shift.x = onArm[ring] - sum.x / sum.y;
  }
  if (sum.w > 0.0) {
    shift.y = between[ring] - sum.z / sum.w;
  }
  tables[TABLE_COLOUR + ring] = shift;
}

// Arm and other cells overlap by their weights, so one pass leaves part of the difference.
@compute @workgroup_size(8, 8)
fn colourApply(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let place = gridPlace(radiusOf(invocation.xy) / 0.15 - 0.5, 6u);
  let ring = TABLE_COLOUR + u32(place.x);
  let shift = mix(tables[ring].xy, tables[ring + 1u].xy, place.y);
  channels[index].w += mix(shift.y, shift.x, armAt(invocation.xy));
}
