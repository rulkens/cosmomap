// milkyWay/dustPatches/amounts.wesl — how much dust where (synth.py's `dust`): the measured radial
// profile, with the painted arms at the measured contrast, times the pattern at every scale of its
// own; each ring's arm and between-arm means are held. In order: `amountsSource` and a blur; a
// histogram of each of 10 rings' arm light (`armRange`, `armHistogram`, `armStats`), its norm
// (`armTerms` + ringSums, `armNorm`); `envelope`; `streakLane` + ringSums, `usualSolve`;
// `shapeDust`; hold.wesl twice; `discTerms` + ringSums, `squeeze`.

import package::milkyWay::dustPatches::mapsParams::MapsParams;
import package::milkyWay::dustPatches::mapsParams::Painted;
import package::milkyWay::dustPatches::mapsParams::isOffDisc;
import package::milkyWay::dustPatches::curves::gridPlace;
import package::milkyWay::dustPatches::curves::atCurve;
import package::milkyWay::dustPatches::tables::TABLE_ARMS;
import package::milkyWay::dustPatches::tables::TABLE_USUAL;

// At r / R = .05, .15 .. .95, 1. PROFILE is the dust by radius of the seven measured galaxies the
// patches come from.
const PROFILE = array<f32, 11>(2.4, 2.5, 3.1, 1.5, 0.81, 0.41, 0.16, 0.06, 0.023, 0.009, 0.0);
const CONTRAST = array<f32, 11>(2.0, 2.4, 2.5, 2.6, 2.7, 2.7, 2.7, 2.9, 3.0, 3.0, 3.0);
const FLOOR = array<f32, 11>(0.2, 0.15, 0.1, 0.08, 0.05, 0.05, 0.08, 0.1, 0.1, 0.1, 0.1);
// How much of the pattern's lane contrast shows, on and between arms. Ten galaxies' photos have no
// lanes to speak of outside 0.6 R, and between the arms half the arms'.
const ARM_LANES = array<f32, 11>(1.0, 1.0, 1.0, 1.0, 0.95, 0.8, 0.65, 0.5, 0.35, 0.25, 0.25);
const BETWEEN_LANES = array<f32, 11>(0.75, 0.8, 0.65, 0.35, 0.1, 0.05, 0.03, 0.02, 0.02, 0.02, 0.02);
// The column's tail over the mean inside .7R, squeezed from the knee up under the ceiling: the 90th
// and 99.5th percentiles by r / R, medians of the seven measured galaxies the patches come from,
// whose medians of the mean are the PROFILE above.
const KNEE = array<f32, 11>(6.0, 6.0, 5.4, 2.9, 1.5, 0.77, 0.26, 0.12, 0.05, 0.015, 0.015);
const CEILING = array<f32, 11>(14.0, 12.0, 14.0, 8.0, 4.4, 1.8, 0.76, 0.26, 0.12, 0.05, 0.05);
// The painted lanes narrower than the envelope's blur are kept on it, this much deeper.
const LANE_GAIN: f32 = 0.8;
// Widths: the part of an arm whose mean is held to the painted arm's.
const HELD_WIDTHS: f32 = 0.3;
// Cells each way along the flow that a between-arm cell is averaged over, so flecks fade.
const STREAK: i32 = 3;
const RINGS: u32 = 10u;
const HISTOGRAM_BINS: u32 = 1024u;
// A ring's words of `histogram`: ~lowest and highest arm light as bits, the bins' counts, then the
// sums of where within its bin each value lies, in 1024ths of a bin.
const RING_WORDS: u32 = 2050u;
const OFF: f32 = 1e9;

@group(0) @binding(0) var<uniform> params: MapsParams;
@group(0) @binding(1) var<storage, read> picture: array<Painted>;
@group(0) @binding(2) var<storage, read> detail: array<vec4f>;    // pattern, young, old, colour
@group(0) @binding(3) var<storage, read> smoothed: array<vec4f>;  // the arms' light, wide and narrow
@group(0) @binding(4) var<storage, read> totals: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> source: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> histogram: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> tables: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> terms: array<vec4f>;
@group(0) @binding(9) var<storage, read_write> bins: array<u32>;
@group(0) @binding(10) var<storage, read_write> work: array<vec4f>;  // envelope, lane, on-arm, r / R
@group(0) @binding(11) var<storage, read_write> held: array<vec4f>;  // hold.wesl's
@group(0) @binding(12) var<storage, read_write> channels: array<vec4f>;  // dust, young, old, colour

// r / R as the painting has it.
fn radiusAt(index: u32) -> f32 {
  let cell = picture[index];
  if (isOffDisc(cell)) {
    return OFF;
  }
  return exp(cell.lnr * 3.0) / params.radiusKpc;
}

fn armRing(radius: f32) -> u32 {
  return min(u32(radius * 10.0), RINGS - 1u);
}

@compute @workgroup_size(8, 8)
fn amountsSource(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let dust = picture[index].dust;
  let painted = max(dust * dust - 1e-4, 0.0);
  source[index] = vec4f(painted, painted, 0.0, 0.0);
}

@compute @workgroup_size(8, 8)
fn armRange(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusAt(index);
  if (radius <= 1.0) {
    // never negative, so the bits are in the values' order
    let bits = bitcast<u32>(smoothed[index].x);
    let ring = armRing(radius) * RING_WORDS;
    atomicMax(&histogram[ring], ~bits);
    atomicMax(&histogram[ring + 1u], bits);
  }
}

// A ring's lowest value and the width of its bins.
fn binsOf(ring: u32) -> vec2f {
  let low = bitcast<f32>(~atomicLoad(&histogram[ring * RING_WORDS]));
  let high = bitcast<f32>(atomicLoad(&histogram[ring * RING_WORDS + 1u]));
  return vec2f(low, (high - low) / f32(HISTOGRAM_BINS));
}

@compute @workgroup_size(8, 8)
fn armHistogram(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusAt(index);
  if (radius > 1.0) {
    return;
  }
  let ring = armRing(radius);
  let span = binsOf(ring);
  let place = clamp((smoothed[index].x - span.x) / max(span.y, 1e-30), 0.0, f32(HISTOGRAM_BINS) - 0.001);
  let first = ring * RING_WORDS + 2u + u32(place);
  atomicAdd(&histogram[first], 1u);
  atomicAdd(&histogram[first + HISTOGRAM_BINS], u32(fract(place) * 1024.0));
}

// The count and sum of a ring's `take` lowest values, or highest; a bin taken in part gives its mean.
fn takeFrom(ring: u32, take: u32, highest: bool) -> vec2f {
  let span = binsOf(ring);
  var count = 0u;
  var sum = 0.0;
  for (var step = 0u; step < HISTOGRAM_BINS && count < take; step++) {
    let bin = select(step, HISTOGRAM_BINS - 1u - step, highest);
    let first = ring * RING_WORDS + 2u + bin;
    let inBin = atomicLoad(&histogram[first]);
    if (inBin > 0u) {
      let part = f32(atomicLoad(&histogram[first + HISTOGRAM_BINS])) / 1024.0 / f32(inBin);
      let taken = min(inBin, take - count);
      count += taken;
      sum += f32(taken) * (span.x + span.y * (f32(bin) + part));
    }
  }
  return vec2f(f32(count), sum);
}

// A ring's power: what its arm light is raised to for its quarters' means to stand as measured.
@compute @workgroup_size(10)
fn armStats(@builtin(global_invocation_id) invocation: vec3u) {
  let ring = invocation.x;
  let all = takeFrom(ring, ~0u, false);
  let count = u32(all.x);
  var stats = vec4f(1.0, 0.0, 1.0, 0.0);
  if (count >= 4u && all.y > 0.0) {
    let mean = all.y / all.x;
    let quarter = count / 4u;
    let top = takeFrom(ring, quarter, true).y / f32(quarter);
    let bottom = takeFrom(ring, quarter, false).y / f32(quarter);
    let spread = top / max(bottom, mean * 0.02);
    var contrast = CONTRAST;
    var power = 0.0;
    if (spread > 1.02) {
      power = min(log(contrast[ring]) / log(spread), 3.0);
    }
    stats = vec4f(mean, power, 1.0, 1.0);
  }
  tables[TABLE_ARMS + ring] = stats;
}

@compute @workgroup_size(8, 8)
fn armTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusAt(index);
  var bin = ~0u;
  if (radius <= 1.0) {
    bin = armRing(radius);
    let stats = tables[TABLE_ARMS + bin];
    terms[index] = vec4f(pow(max(smoothed[index].x / stats.x, 0.05), stats.y), 1.0, 0.0, 0.0);
  }
  bins[index] = bin;
}

@compute @workgroup_size(10)
fn armNorm(@builtin(global_invocation_id) invocation: vec3u) {
  let ring = invocation.x;
  if (tables[TABLE_ARMS + ring].w > 0.0) {
    tables[TABLE_ARMS + ring].z = totals[ring].x / totals[ring].y;
  }
}

@compute @workgroup_size(8, 8)
fn envelope(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusAt(index);
  var out = vec4f(0.0, 0.0, 0.0, radius);
  if (radius < 1.0) {
    let place = gridPlace(radius * 10.0 - 0.5, RINGS);
    let ring = TABLE_ARMS + u32(place.x);
    let stats = mix(tables[ring], tables[ring + 1u], place.y);
    let wide = smoothed[index].x;
    let share = max(wide / stats.x, 0.05);
    // the painted lane stays long and narrow, which the wide blur alone would melt into blobs
    let ridge = max(smoothed[index].y - wide, 0.0) / max(stats.x, 1e-9);
    let onArm = picture[index].dist / HELD_WIDTHS;
    out.x = atCurve(radius, PROFILE) * pow(share, stats.y) / stats.z * (1.0 + LANE_GAIN * ridge);
    out.y = detail[index].x + atCurve(radius, FLOOR);
    out.z = exp(-onArm * onArm);
  }
  work[index] = out;
}

// Between the arms only what runs some way along the flow stays: a lone fleck averages out
// (synth.py's `streak`, edges held).
fn streaked(coord: vec2u) -> f32 {
  let cell = picture[coord.y * params.side + coord.x];
  let angle = 0.5 * atan2(cell.s2, cell.c2);
  let step = vec2f(cos(angle), sin(angle));
  let last = f32(params.side - 1u);
  var sum = 0.0;
  for (var along = -STREAK; along <= STREAK; along++) {
    let point = clamp(vec2f(coord) + f32(along) * step, vec2f(0.0), vec2f(last));
    let base = min(floor(point), vec2f(last - 1.0));
    let part = point - base;
    let index = u32(base.y) * params.side + u32(base.x);
    sum += mix(
      mix(work[index].y, work[index + 1u].y, part.x),
      mix(work[index + params.side].y, work[index + params.side + 1u].y, part.x),
      part.y,
    );
  }
  return sum / f32(2 * STREAK + 1);
}

@compute @workgroup_size(8, 8)
fn streakLane(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let own = work[index];
  var lane = 0.0;
  var bin = ~0u;
  if (own.w < 1.0) {
    lane = mix(streaked(invocation.xy), own.y, own.z);
    bin = u32(own.w * 20.0);
  }
  held[index] = vec4f(lane, 0.0, 0.0, 0.0);
  terms[index] = vec4f(lane, 1.0, 0.0, 0.0);
  bins[index] = bin;
}

@compute @workgroup_size(20)
fn usualSolve(@builtin(global_invocation_id) invocation: vec3u) {
  let sum = totals[invocation.x];
  tables[TABLE_USUAL + invocation.x] = vec4f(sum.x / max(sum.y, 1.0), 0.0, 0.0, 0.0);
}

// Lanes as strong as the photos show them: full inside, faint outward and between the arms.
@compute @workgroup_size(8, 8)
fn shapeDust(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let own = work[index];
  var shaped = 0.0;
  if (own.w < 1.0) {
    let contrast = mix(atCurve(own.w, BETWEEN_LANES), atCurve(own.w, ARM_LANES), own.z);
    let place = gridPlace(own.w * 20.0 - 0.5, 20u);
    let ring = TABLE_USUAL + u32(place.x);
    let strength = held[index].x / max(mix(tables[ring].x, tables[ring + 1u].x, place.y), 1e-6);
    shaped = own.x * max(1.0 + contrast * (strength - 1.0), 0.0);
  }
  held[index] = vec4f(shaped, own.x, own.w, own.z);
}

@compute @workgroup_size(8, 8)
fn discTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  terms[index] = vec4f(held[index].x, 1.0, 0.0, 0.0);
  bins[index] = select(~0u, 0u, held[index].z < 1.0);
}

// Over the disc's mean, as the renderer reads it: the tail is squeezed under what documents hold.
@compute @workgroup_size(8, 8)
fn squeeze(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = held[index].z;
  var value = 0.0;
  if (radius < 1.0) {
    value = held[index].x * totals[0].y / totals[0].x;
    let knee = atCurve(radius, KNEE);
    let room = atCurve(radius, CEILING) - knee;
    if (value > knee) {
      // held to 20: Metal's tanh of a large number is NaN
      value = knee + room * tanh(min((value - knee) / room, 20.0));
    }
  }
  channels[index] = vec4f(value, 0.0, 0.0, 0.0);
}
