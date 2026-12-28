// milkyWay/dustPatches/dustPatches.wesl — a dust pattern quilted from measured patches (Efros and
// Freeman 2001). Blocks of one wave do not touch: search (coarse, keep, full, choose), then paste
// (sample, cut). Follows tools/galaxy-dust/patches/synth.py, whose names and constants these are; among
// the good candidates this one picks by hash, so that an edit elsewhere keeps the pick.

import package::milkyWay::dustPatches::target::Target;

struct DustPatchesParams {
  canvas: vec2<u32>,   // cells; the disc's grid with BLOCK of margin on every side
  first: u32,          // this wave's blocks
  count: u32,
  nCentres: u32,
}

struct Cell {
  dist: f32,
  lnr: f32,
  level: f32,
  angle: f32,
  v: f32,
  coef: f32,           // cubic B-spline coefficient of v
  bend: f32,
  inside: f32,
  youngCoef: f32,      // light over its own blur; old and colour are read bilinearly
  old: f32,
  colour: f32,
  pad: f32,
}

struct Block {
  top: u32,
  left: u32,
  seed: u32,
  pad: u32,
  galaxy: u32,
  x: u32,
  y: u32,
  flip: u32,
}

const BLOCK: u32 = 40u;
const OVERLAP: u32 = 14u;
const DRAWN: u32 = 1500u;    // source centres tried per block, each in both directions
const GROUP: u32 = 30u;      // candidates of which the coarse pass keeps one
const KEPT: u32 = 100u;
const COARSE: u32 = 6u;      // coarse samples per side, at cells 2, 9, ... 37
const REGION: u32 = 12100u;  // vec4 of scratch per block: KEPT * BLOCK * 3 sums, then KEPT finalists
const FINALISTS: u32 = 12000u;
const TOLERANCE: f32 = 1.08;
const REUSE: f32 = 1.5;          // cost of a source taken once already, synth.py's
const UNFILLED: f32 = 1000.0;
const FEATHER: f32 = 2.0;      // cells: half the width light is eased over, across the dust's seam
const ARM: f32 = 14.0;
const TURN: f32 = 1.5;
const RADIUS: f32 = 0.6;
const LEVEL: f32 = 2.0;
const ONARM: f32 = 14.0;
const PI: f32 = 3.14159265;

@group(0) @binding(0) var<uniform> params: DustPatchesParams;
@group(0) @binding(1) var<storage, read> cells: array<Cell>;
@group(0) @binding(2) var<storage, read> galaxies: array<vec4<u32>>;  // first cell, width, height, wind
@group(0) @binding(3) var<storage, read> centres: array<u32>;         // x | y << 12 | galaxy << 24
@group(0) @binding(4) var<storage, read> targets: array<Target>;
@group(0) @binding(5) var<storage, read_write> blocks: array<Block>;
@group(0) @binding(6) var<storage, read_write> canvas: array<vec4<f32>>;  // dust, young, old, colour; dust -1 = unfilled
@group(0) @binding(7) var<storage, read_write> scratch: array<vec4<f32>>;

fn hash(value: u32) -> u32 {
  var mixed = value * 747796405u + 2891336453u;
  mixed = ((mixed >> ((mixed >> 28u) + 4u)) ^ mixed) * 277803737u;
  return (mixed >> 22u) ^ mixed;
}

struct Candidate {
  galaxy: u32,
  x: u32,
  y: u32,
  flip: u32,
}

fn candidate(block: u32, index: u32) -> Candidate {
  let packed = centres[hash(blocks[block].seed + index / 2u) % params.nCentres];
  return Candidate(packed >> 24u, packed & 4095u, (packed >> 12u) & 4095u, index & 1u);
}

struct Warp {
  centre: vec2<f32>,
  along: vec2<f32>,    // source direction of the target's flow, and the angles it was built from
  angle: f32,
  targetAngle: f32,
  mirror: f32,
  curve: f32,
}

// The target block's flow laid onto a candidate's: turned, mirrored and bent.
fn warpOf(block: u32, pick: Candidate) -> Warp {
  let atlas = galaxies[pick.galaxy];
  let cell = cells[atlas.x + pick.y * atlas.y + pick.x];
  let spot = vec2<u32>(blocks[block].left, blocks[block].top) + BLOCK / 2u;
  let goal = targetAt(spot);
  let angle = cell.angle + f32(pick.flip) * PI;
  let mirror = select(-1.0, 1.0, atlas.w == u32(targets[0].wind));
  let curve = cell.bend * select(1.0, -1.0, cos(angle) < 0.0) * mirror - goal.bend;
  return Warp(vec2<f32>(f32(pick.x), f32(pick.y)), vec2<f32>(cos(angle), sin(angle)), angle, goal.angle, mirror, curve);
}

fn source(warp: Warp, offset: vec2<f32>) -> vec2<f32> {
  let flow = vec2<f32>(cos(warp.targetAngle), sin(warp.targetAngle));
  let along = dot(offset, flow);
  let bent = clamp(along, -25.0, 25.0);
  let normal = (dot(offset, vec2<f32>(-flow.y, flow.x)) + warp.curve * bent * bent / 2.0) * warp.mirror;
  return warp.centre + vec2<f32>(along * warp.along.x - normal * warp.along.y, along * warp.along.y + normal * warp.along.x);
}

fn targetAt(spot: vec2<u32>) -> Target {
  let size = vec2<i32>(params.canvas) - i32(2u * BLOCK);
  let point = clamp(vec2<i32>(spot) - i32(BLOCK), vec2<i32>(0), size - 1);
  return targets[u32(point.y * size.x + point.x)];
}

// Sums over target cells of one candidate's mismatch: (dist, turn, level, weight),
// (radius, on-arm level, arm weight, unusable), (overlap, known cells).
struct Sums {
  a: vec4<f32>,
  b: vec4<f32>,
  c: vec4<f32>,
}

// The pattern's usual strength (square root) across an arm, in widths from its middle, + outward.
fn across(widths: f32) -> f32 {
  var place = array<f32, 7>(-4.0, -2.0, -0.6, 0.0, 0.6, 2.0, 4.0);
  var levels = array<f32, 7>(0.75, 0.75, 1.2, 1.3, 0.9, 0.7, 0.75);
  if (widths <= place[0]) { return levels[0]; }
  for (var knot = 1u; knot < 7u; knot++) {
    if (widths <= place[knot]) { return mix(levels[knot - 1u], levels[knot], (widths - place[knot - 1u]) / (place[knot] - place[knot - 1u])); }
  }
  return levels[6];
}

fn addCell(sums: ptr<function, Sums>, block: u32, pick: Candidate, warp: Warp, place: vec2<u32>, overlap: bool) {
  let spot = vec2<u32>(blocks[block].left, blocks[block].top) + place;
  let want = targetAt(spot);
  let point = source(warp, vec2<f32>(place) - f32(BLOCK - 1u) / 2.0);
  let atlas = galaxies[pick.galaxy];
  let nearest = vec2<i32>(round(point));
  let out = any(nearest < vec2<i32>(0)) || nearest.x >= i32(atlas.y) || nearest.y >= i32(atlas.z);
  let near = clamp(nearest, vec2<i32>(0), vec2<i32>(i32(atlas.y), i32(atlas.z)) - 1);
  let cell = cells[atlas.x + u32(near.y) * atlas.y + u32(near.x)];
  let weight = exp(-(want.dist / 0.45) * (want.dist / 0.45)) + 0.15;
  let arm = exp(-(want.dist / 0.3) * (want.dist / 0.3));
  // the source's direction as it lands in the target
  let landed = 2.0 * warp.mirror * (cell.angle - (warp.angle - warp.mirror * warp.targetAngle));
  let gap = cell.dist - want.dist;
  let level = cell.level - across(want.dist * 4.0);
  let radius = cell.lnr - want.lnr;
  (*sums).a += vec4<f32>(
    gap * gap * weight,
    (1.0 - cos(landed) * want.c2 - sin(landed) * want.s2) * weight,
    level * level * weight,
    weight);
  (*sums).b += vec4<f32>(
    radius * radius,
    (cell.level - 1.3) * (cell.level - 1.3) * arm,
    arm,
    select(0.0, 1.0, out || cell.inside < 0.5));
  if (overlap) {
    let old = canvas[spot.y * params.canvas.x + spot.x].x;
    if (old >= 0.0) { (*sums).c += vec4<f32>((cell.v - old) * (cell.v - old), 1.0, 0.0, 0.0); }
  }
}

fn costOf(sums: Sums, count: f32) -> f32 {
  var cost = (ARM * sums.a.x + TURN * sums.a.y + LEVEL * sums.a.z) / sums.a.w;
  cost += (RADIUS * sums.b.x + 100.0 * sums.b.w) / count;
  // an arm crosses the block: it must not break there
  if (sums.b.z > 20.0 * count / f32(BLOCK * BLOCK)) { cost += ONARM * sums.b.y / sums.b.z; }
  if (sums.c.y > 0.0) { cost += sums.c.x / sums.c.y / 0.25; }
  return cost;
}

@compute @workgroup_size(64)
fn coarse(@builtin(global_invocation_id) thread: vec3<u32>) {
  let slot = thread.x / (2u * DRAWN);
  if (slot >= params.count) { return; }
  let block = params.first + slot;
  let index = thread.x % (2u * DRAWN);
  let pick = candidate(block, index);
  let warp = warpOf(block, pick);
  var sums: Sums;
  for (var line = 0u; line < COARSE; line++) {
    for (var column = 0u; column < COARSE; column++) {
      addCell(&sums, block, pick, warp, vec2<u32>(column, line) * 7u + 2u, false);
    }
  }
  scratch[slot * REGION + index].x = costOf(sums, f32(COARSE * COARSE));
}

@compute @workgroup_size(64)
fn keep(@builtin(global_invocation_id) thread: vec3<u32>) {
  let slot = thread.x / KEPT;
  if (slot >= params.count) { return; }
  let group = thread.x % KEPT;
  var best = group * GROUP;
  for (var item = best + 1u; item < group * GROUP + GROUP; item++) {
    if (scratch[slot * REGION + item].x < scratch[slot * REGION + best].x) { best = item; }
  }
  // past the coarse costs, so no other group's are overwritten
  scratch[slot * REGION + FINALISTS + group].x = f32(best);
}

// How many blocks of earlier waves took what `pick` would take, each by the share of a block the two
// have in common. Without it, neighbours paste one best source over and over, a lattice in the light.
fn reused(pick: Candidate) -> f32 {
  var uses = 0.0;
  for (var other = 0u; other < params.first; other++) {
    if (blocks[other].galaxy != pick.galaxy) { continue; }
    let apart = abs(vec2<f32>(f32(blocks[other].x), f32(blocks[other].y)) - vec2<f32>(f32(pick.x), f32(pick.y)));
    let both = max(vec2<f32>(1.0) - apart / f32(BLOCK), vec2<f32>(0.0));
    uses += both.x * both.y;
  }
  return uses;
}

@compute @workgroup_size(64)
fn full(@builtin(global_invocation_id) thread: vec3<u32>) {
  let slot = thread.x / (KEPT * BLOCK);
  if (slot >= params.count) { return; }
  let block = params.first + slot;
  let finalist = (thread.x % (KEPT * BLOCK)) / BLOCK;
  let row = thread.x % BLOCK;
  let pick = candidate(block, u32(scratch[slot * REGION + FINALISTS + finalist].x));
  let warp = warpOf(block, pick);
  var sums: Sums;
  for (var column = 0u; column < BLOCK; column++) {
    addCell(&sums, block, pick, warp, vec2<u32>(column, row), true);
  }
  // one row's share, so that the rows' sum holds it once; here, where the finalists run side by side
  if (row == 0u) { sums.c.z = REUSE * reused(pick); }
  let out = slot * REGION + (finalist * BLOCK + row) * 3u;
  scratch[out] = sums.a;
  scratch[out + 1u] = sums.b;
  scratch[out + 2u] = sums.c;
}

@compute @workgroup_size(1)
fn choose(@builtin(global_invocation_id) thread: vec3<u32>) {
  let slot = thread.x;
  if (slot >= params.count) { return; }
  let block = params.first + slot;
  var costs: array<f32, 100>;
  var least = 1e30;
  for (var ranked = 0u; ranked < KEPT; ranked++) {
    var sums: Sums;
    for (var row = 0u; row < BLOCK; row++) {
      let place = slot * REGION + (ranked * BLOCK + row) * 3u;
      sums.a += scratch[place];
      sums.b += scratch[place + 1u];
      sums.c += scratch[place + 2u];
    }
    costs[ranked] = costOf(sums, f32(BLOCK * BLOCK)) + sums.c.z;
    least = min(least, costs[ranked]);
  }
  // Of the good, the one whose own draw hashes lowest, not the nth of them: an edit far away that
  // nudges the costs then leaves the pick alone, unless that very one drops out.
  var chosen = 0u;
  var lowest = 0xffffffffu;
  for (var ranked = 0u; ranked < KEPT; ranked++) {
    let drawn = u32(scratch[slot * REGION + FINALISTS + ranked].x);
    let ticket = hash(blocks[block].seed ^ hash(drawn));
    if (costs[ranked] <= least * TOLERANCE && ticket <= lowest) {
      chosen = drawn;
      lowest = ticket;
    }
  }
  let pick = candidate(block, chosen);
  blocks[block].galaxy = pick.galaxy;
  blocks[block].x = pick.x;
  blocks[block].y = pick.y;
  blocks[block].flip = pick.flip;
}

fn mirrored(item: i32, count: i32) -> i32 {
  let period = 2 * count - 2;
  let wrapped = ((item % period) + period) % period;
  return select(wrapped, period - wrapped, wrapped >= count);
}

fn weights(phase: f32) -> vec4<f32> {
  let rest = 1.0 - phase;
  return vec4<f32>(rest * rest * rest, 3.0 * phase * phase * phase - 6.0 * phase * phase + 4.0, 3.0 * rest * rest * rest - 6.0 * rest * rest + 4.0, phase * phase * phase) / 6.0;
}

// The picked source under each cell of the block, resampled once: cubic B-spline for dust and young.
@compute @workgroup_size(64)
fn sample(@builtin(global_invocation_id) thread: vec3<u32>) {
  let slot = thread.x / (BLOCK * BLOCK);
  if (slot >= params.count) { return; }
  let block = params.first + slot;
  let index = thread.x % (BLOCK * BLOCK);
  let chosen = blocks[block];
  let pick = Candidate(chosen.galaxy, chosen.x, chosen.y, chosen.flip);
  let atlas = galaxies[pick.galaxy];
  let point = source(warpOf(block, pick), vec2<f32>(vec2<u32>(index % BLOCK, index / BLOCK)) - f32(BLOCK - 1u) / 2.0);
  let base = vec2<i32>(floor(point)) - 1;
  let byX = weights(fract(point.x));
  let byY = weights(fract(point.y));
  var cubic = vec2<f32>(0.0);
  for (var tap = 0; tap < 4; tap++) {
    let line = atlas.x + u32(mirrored(base.y + tap, i32(atlas.z))) * atlas.y;
    for (var item = 0; item < 4; item++) {
      let cell = cells[line + u32(mirrored(base.x + item, i32(atlas.y)))];
      cubic += byX[item] * byY[tap] * vec2<f32>(cell.coef, cell.youngCoef);
    }
  }
  let part = fract(point);
  var linear = vec2<f32>(0.0);
  for (var corner = 0u; corner < 4u; corner++) {
    let step = vec2<u32>(corner & 1u, corner >> 1u);
    let spot = base + 1 + vec2<i32>(step);
    let share = select(1.0 - part, part, step == vec2<u32>(1u));
    let cell = cells[atlas.x + u32(mirrored(spot.y, i32(atlas.z))) * atlas.y + u32(mirrored(spot.x, i32(atlas.y)))];
    linear += share.x * share.y * vec2<f32>(cell.old, cell.colour);
  }
  scratch[slot * REGION + index] = vec4<f32>(max(cubic, vec2<f32>(0.0)), linear);
}

// The new patch's share of a cell so many cells past a seam.
fn eased(past: f32) -> f32 {
  return clamp(past / (2.0 * FEATHER) + 0.5, 0.0, 1.0);
}

// Per row of an overlap strip `along` rows long, the first column that is the new patch's:
// the minimum-error path between old and new.
fn seam(error: ptr<function, array<f32, 560>>) -> array<u32, 40> {
  var total: array<f32, 560>;
  for (var lane = 0u; lane < BLOCK; lane++) {
    for (var pick = 0u; pick < OVERLAP; pick++) {
      var least = 0.0;
      if (lane > 0u) {
        least = total[(lane - 1u) * OVERLAP + pick];
        if (pick > 0u) { least = min(least, total[(lane - 1u) * OVERLAP + pick - 1u]); }
        if (pick + 1u < OVERLAP) { least = min(least, total[(lane - 1u) * OVERLAP + pick + 1u]); }
      }
      total[lane * OVERLAP + pick] = (*error)[lane * OVERLAP + pick] + least;
    }
  }
  var path: array<u32, 40>;
  var lower = 0u;
  var limit = OVERLAP;
  for (var knot = 0u; knot < BLOCK; knot++) {
    let lane = BLOCK - 1u - knot;
    var best = lower;
    for (var pick = lower + 1u; pick < limit; pick++) {
      if (total[lane * OVERLAP + pick] < total[lane * OVERLAP + best]) { best = pick; }
    }
    path[lane] = best;
    lower = max(best, 1u) - 1u;
    limit = min(best + 2u, OVERLAP);
  }
  return path;
}

@compute @workgroup_size(1)
fn cut(@builtin(global_invocation_id) thread: vec3<u32>) {
  let slot = thread.x;
  if (slot >= params.count) { return; }
  let chosen = blocks[params.first + slot];
  let origin = chosen.top * params.canvas.x + chosen.left;
  var left: array<f32, 560>;
  var top: array<f32, 560>;
  var leftAny = false;
  var topAny = false;
  for (var item = 0u; item < BLOCK; item++) {
    // a row filled only partly keeps its path on filled cells
    var leftRow = false;
    var topRow = false;
    for (var knot = 0u; knot < OVERLAP; knot++) {
      leftRow = leftRow || canvas[origin + item * params.canvas.x + knot].x >= 0.0;
      topRow = topRow || canvas[origin + knot * params.canvas.x + item].x >= 0.0;
    }
    leftAny = leftAny || leftRow;
    topAny = topAny || topRow;
    for (var knot = 0u; knot < OVERLAP; knot++) {
      let before = canvas[origin + item * params.canvas.x + knot].x;
      let gapLeft = scratch[slot * REGION + item * BLOCK + knot].x - before;
      left[item * OVERLAP + knot] = select(select(0.0, UNFILLED, leftRow), gapLeft * gapLeft, before >= 0.0);
      let above = canvas[origin + knot * params.canvas.x + item].x;
      let gapTop = scratch[slot * REGION + knot * BLOCK + item].x - above;
      top[item * OVERLAP + knot] = select(select(0.0, UNFILLED, topRow), gapTop * gapTop, above >= 0.0);
    }
  }
  var fromLeft: array<u32, 40>;
  var fromTop: array<u32, 40>;
  if (leftAny) { fromLeft = seam(&left); }
  if (topAny) { fromTop = seam(&top); }
  for (var line = 0u; line < BLOCK; line++) {
    for (var column = 0u; column < BLOCK; column++) {
      let place = origin + line * params.canvas.x + column;
      let before = canvas[place];
      let value = scratch[slot * REGION + line * BLOCK + column];
      let taken = before.x < 0.0
        || ((column >= OVERLAP || column >= fromLeft[line]) && (line >= OVERLAP || line >= fromTop[column]));
      // Light has no edge to cut along, so it is eased over the dust's seam; but from all old to all
      // new within the overlap, or a seam hugging either side leaves a straight step there.
      var share = 1.0;
      if (before.x >= 0.0) {
        if (leftAny && column < OVERLAP) { share *= eased(f32(column) - clamp(f32(fromLeft[line]), FEATHER, f32(OVERLAP) - FEATHER - 1.0) + 0.5); }
        if (topAny && line < OVERLAP) { share *= eased(f32(line) - clamp(f32(fromTop[column]), FEATHER, f32(OVERLAP) - FEATHER - 1.0) + 0.5); }
        // the block up and to the right is already there, so this one's right edge ends on it
        if (canvas[origin + line * params.canvas.x + BLOCK].x >= 0.0) {
          share *= clamp((f32(BLOCK - column) - 0.5) / (2.0 * FEATHER), 0.0, 1.0);
        }
      }
      canvas[place] = vec4<f32>(select(before.x, value.x, taken), mix(before.yzw, value.yzw, share));
    }
  }
}
