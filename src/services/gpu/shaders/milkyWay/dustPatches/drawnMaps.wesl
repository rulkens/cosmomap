// milkyWay/dustPatches/drawnMaps.wesl — the quilted channels as a drawn galaxy's map codes. A bar:
// `barTerms` + ringSums, `barSolve`, `barApply`. Measured rings: `ringTerms` + ringSums, `ringOwn`,
// `ringWanted` + ringSums, `ringSolve`, `ringApply`. Then `litTerms` + ringSums' max, `takeMax`,
// `offTerms` + ringSums, `codes`.

import package::milkyWay::dustPatches::mapsParams::MapsParams;
import package::milkyWay::dustPatches::mapsParams::Painted;
import package::milkyWay::dustPatches::mapsParams::placeOf;
import package::milkyWay::dustPatches::curves::gridPlace;
import package::milkyWay::dustPatches::tables::TABLE_BAR;
import package::milkyWay::dustPatches::tables::TABLE_MAX;
import package::milkyWay::dustPatches::tables::TABLE_UNIT;
import package::milkyWay::dustPatches::tables::TABLE_OWN;

struct DrawnParams {
  bar: vec4f,          // angle, half length, width over that
  stretches: u32,
  stretchReach: i32,   // cells of the window a stretch's gain covers, each way
  stretchSigma: f32,   // cells
  rMin: f32,           // measured rings are even in ln r from here to the edge
  rings: vec4u,        // how many of them for dust, young, old and colour
}

// Painted rings, many enough for the sharpest ring a measured profile holds.
const BINS: u32 = 96u;
// The most a ring is raised over its share: past the painter's own end it holds only specks.
const MOST_GAIN: f32 = 3.0;
// A g-r the colour is stored about: the bytes start at -0.2, and decoding takes the mean out.
const COLOUR_LIFT: f32 = 0.6;
// lightGuide's PREDICTED_LINE_POWERS of young light.
const LINE_POWER: f32 = 0.69;

@group(0) @binding(0) var<uniform> params: MapsParams;
@group(0) @binding(1) var<uniform> drawn: DrawnParams;
@group(0) @binding(2) var<storage, read> picture: array<Painted>;
@group(0) @binding(3) var<storage, read> totals: array<vec4f>;
@group(0) @binding(4) var<storage, read> stretches: array<vec4f>;  // x, y in cells, gain - 1
@group(0) @binding(5) var<storage, read> measured: array<f32>;     // each channel's rings, end to end
@group(0) @binding(6) var<storage, read_write> tables: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> terms: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> bins: array<u32>;
@group(0) @binding(9) var<storage, read_write> lit: array<vec4f>;        // .x: young light with its complexes
@group(0) @binding(10) var<storage, read_write> channels: array<vec4f>;  // dust, young, old, colour
// Per cell: dust, old, young and line codes, a byte each; the colour's; `lit`'s bits.
@group(0) @binding(11) var<storage, read_write> out: array<u32>;

fn radiusOf(coord: vec2u) -> f32 {
  return length(placeOf(coord, params.side));
}

// The disc's cells, in whole numbers so that the rim is where the CPU counts it.
fn onDisc(coord: vec2u) -> bool {
  let fromCentre = vec2i(2u * coord + 1u) - i32(params.side);
  return u32(fromCentre.x * fromCentre.x + fromCentre.y * fromCentre.y) < params.side * params.side;
}

fn painted(cell: u32) -> vec3f {
  let code = vec3f(picture[cell].dust, picture[cell].young, picture[cell].old);
  return max(code * code - 1e-4, vec3f(0.0));
}

// A bar's stars are old and its dust runs in two lanes: inside it the painted picture stands alone,
// without the quilt's clumps, and dust keeps each ring's quilted total.
@compute @workgroup_size(8, 8)
fn barTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  terms[index] = vec4f(channels[index].x, painted(index).x, 0.0, 0.0);
  bins[index] = min(u32(radiusOf(invocation.xy) * 20.0), 19u);
}

@compute @workgroup_size(20)
fn barSolve(@builtin(global_invocation_id) invocation: vec3u) {
  let sum = totals[invocation.x];
  tables[TABLE_BAR + invocation.x] = vec4f(sum.x / max(sum.y, 1e-6), 0.0, 0.0, 0.0);
}

@compute @workgroup_size(8, 8)
fn barApply(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let point = placeOf(invocation.xy, params.side);
  let along = vec2f(cos(drawn.bar.x), sin(drawn.bar.x));
  let lengthways = dot(point, along) / drawn.bar.y;
  let across = (point.y * along.x - point.x * along.y) / (drawn.bar.z * drawn.bar.y);
  let squared = vec2f(lengthways * lengthways, across * across);
  let within = exp(-dot(squared * squared, squared));
  if (within < 1e-3) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  // between the rings' centres, or the steps from ring to ring show across the bar
  let place = gridPlace(length(point) * 20.0 - 0.5, 20u);
  let ring = TABLE_BAR + u32(place.x);
  let own = painted(index);
  let lanes = vec3f(own.x * mix(tables[ring].x, tables[ring + 1u].x, place.y), own.yz);
  channels[index] = vec4f(mix(channels[index].xyz, lanes, within), channels[index].w);
}

// The measured rings are even in ln r, as a polar map's are; `count` of them from `first`.
fn measuredAt(radius: f32, first: u32, count: u32) -> f32 {
  let fromEdge = log(max(radius, drawn.rMin)) / log(drawn.rMin);
  let place = gridPlace(f32(count) * (1.0 - fromEdge) - 0.5, count);
  let low = first + u32(place.x);
  return mix(measured[low], measured[low + 1u], place.y);
}

// What the measured profile says of a disc's cell, its dust, young and old light.
fn wantedAt(radius: f32) -> vec3f {
  if (radius >= 1.0) {
    return vec3f(0.0);
  }
  let counts = drawn.rings;
  return vec3f(
    measuredAt(radius, 0u, counts.x),
    measuredAt(radius, counts.x, counts.y),
    measuredAt(radius, counts.x + counts.y, counts.z),
  );
}

fn paintedRing(radius: f32) -> u32 {
  return select(~0u, u32(radius * f32(BINS)), radius < 1.0);
}

@compute @workgroup_size(8, 8)
fn ringTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  terms[index] = channels[index];
  bins[index] = paintedRing(radiusOf(invocation.xy));
}

@compute @workgroup_size(32)
fn ringOwn(@builtin(global_invocation_id) invocation: vec3u) {
  tables[TABLE_OWN + invocation.x] = totals[invocation.x];
}

@compute @workgroup_size(8, 8)
fn ringWanted(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusOf(invocation.xy);
  terms[index] = vec4f(wantedAt(radius), 1.0);
  bins[index] = paintedRing(radius);
}

// The profile in the channels' own units, the two agreeing on the disc's total; and each painted
// ring's mean.
@compute @workgroup_size(1)
fn ringSolve() {
  var own = vec3f(0.0);
  var said = vec3f(0.0);
  for (var bin = 0u; bin < BINS; bin++) {
    own += tables[TABLE_OWN + bin].xyz;
    said += totals[bin].xyz;
    tables[TABLE_OWN + bin] /= max(totals[bin].w, 1.0);
  }
  tables[TABLE_UNIT] = vec4f(own / max(said, vec3f(1e-9)), 0.0);
}

// Every ring's mean set to the measured one: where along a ring the light and dust lie stays the
// painter's. Dust, young and old keep only the measured profile's shape, their totals being the
// galaxy's own numbers; colour is moved by the ring's difference.
@compute @workgroup_size(8, 8)
fn ringApply(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let radius = radiusOf(invocation.xy);
  let place = gridPlace(radius * f32(BINS) - 0.5, BINS);
  let ring = TABLE_OWN + u32(place.x);
  let own = mix(tables[ring], tables[ring + 1u], place.y);
  let gain = min(vec3f(MOST_GAIN), wantedAt(radius) * tables[TABLE_UNIT].xyz / max(own.xyz, vec3f(1e-9)));
  let counts = drawn.rings;
  let said = measuredAt(radius, counts.x + counts.y + counts.z, counts.w);
  let colour = channels[index].w + said - own.w;
  channels[index] = vec4f(channels[index].xyz * gain, colour);
}

// Young light comes in the same complexes as the HII regions: each stretch's gain about its centre,
// shared where they overlap, 1 away from every arm.
fn complexGain(coord: vec2u) -> f32 {
  let cell = vec2i(coord);
  var excess = 0.0;
  var weight = 0.0;
  for (var each = 0u; each < drawn.stretches; each++) {
    let stretch = stretches[each];
    let first = vec2i(floor(stretch.xy + 0.5)) - drawn.stretchReach;
    if (any(cell < first) || any(cell > first + 2 * drawn.stretchReach)) {
      continue;
    }
    let off = vec2f(coord) - stretch.xy;
    let near = exp(-dot(off, off) / (2.0 * drawn.stretchSigma * drawn.stretchSigma));
    excess += near * stretch.z;
    weight += near;
  }
  return 1.0 + excess / max(weight, 1.0);
}

fn lineLight(young: f32) -> f32 {
  return select(0.0, pow(young, LINE_POWER), young > 0.0);
}

@compute @workgroup_size(8, 8)
fn litTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  var young = 0.0;
  var old = 0.0;
  if (onDisc(invocation.xy)) {
    young = channels[index].y * complexGain(invocation.xy);
    old = channels[index].z;
  }
  lit[index] = vec4f(young, 0.0, 0.0, 0.0);
  terms[index] = vec4f(channels[index].x, old, young, lineLight(young));
  bins[index] = 0u;
}

@compute @workgroup_size(1)
fn takeMax() {
  tables[TABLE_MAX] = totals[0];
}

@compute @workgroup_size(8, 8)
fn offTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  var term = vec4f(0.0);
  if (onDisc(invocation.xy)) {
    term = vec4f(channels[index].w, 1.0, 0.0, 0.0);
  }
  terms[index] = term;
  bins[index] = 0u;
}

// `decodeGalaxyMap`'s 'light' codes: the square root of the share of the brightest cell.
fn lightCode(value: f32, most: f32) -> u32 {
  if (most <= 0.0) {
    return 0u;
  }
  return u32(floor(255.0 * min(1.0, sqrt(max(value, 0.0) / most)) + 0.5));
}

@compute @workgroup_size(8, 8)
fn codes(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let young = lit[index].x;
  let inside = onDisc(invocation.xy);
  let most = tables[TABLE_MAX];
  // A decode takes the square's mean as its zero; the cells off the disc, which have no light, hold
  // whatever makes that mean the colour's own zero.
  var colour = -totals[0].x / (f32(params.side * params.side) - totals[0].y);
  var old = 0.0;
  if (inside) {
    colour = channels[index].w;
    old = channels[index].z;
  }
  out[3u * index] = lightCode(channels[index].x, most.x) | (lightCode(old, most.y) << 8u) |
    (lightCode(young, most.z) << 16u) | (lightCode(lineLight(young), most.w) << 24u);
  out[3u * index + 1u] = u32(floor(255.0 * clamp((colour + COLOUR_LIFT + 0.2) / 1.6, 0.0, 1.0) + 0.5));
  out[3u * index + 2u] = bitcast<u32>(young);
}
