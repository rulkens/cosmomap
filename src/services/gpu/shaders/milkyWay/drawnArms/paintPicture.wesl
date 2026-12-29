// milkyWay/drawnArms/paintPicture.wesl — the crude picture of a drawn galaxy that the patches are laid
// over: eight channels a cell of a face-on square, disc radius 1. In order: `arms` (each arm's light
// and dust, and the arms' geometry), `ringRowsArms` + `ringMeansArms`, `light` (disc profiles),
// `ringRowsDust` + `ringMeansDust`, `finish` (bar, disc's end, colour, encoding). `packPainting` lays
// out what is read.

const DRAWN_ARMS_RMIN: f32 = 0.02;
const DRAWN_ARMS_RINGS: u32 = 64u;
const DRAWN_ARMS_DISC: f32 = 0.995;
const DRAWN_ARMS_MOST_REACH: f32 = 0.93;
const DRAWN_ARMS_YOUNG_WIDTH: f32 = 1.07;
const DRAWN_ARMS_OLD_WIDTH: f32 = 1.42;
const DRAWN_ARMS_GR_RADII = array<f32, 6>(0.07, 0.22, 0.37, 0.52, 0.67, 0.82);
const DRAWN_ARMS_GR = array<f32, 6>(0.65, 0.56, 0.52, 0.5, 0.49, 0.5);
const DRAWN_ARMS_BAR_WARMTH: f32 = 0.14;
const DRAWN_ARMS_BAR_YOUNG: f32 = 0.05;
const DRAWN_ARMS_NUCLEAR_RING: f32 = 0.1;
const DRAWN_ARMS_RING_YOUNG: f32 = 5.0;
const DRAWN_ARMS_LANE_OFFSET: f32 = 0.15;
const DRAWN_ARMS_LANE_WIDTH: f32 = 0.14;
const DRAWN_ARMS_LANE_DUST: f32 = 2.0;
const DRAWN_ARMS_BAR_HOLLOW: f32 = 0.3775406687981454;
const DRAWN_ARMS_BAR_OLD: f32 = 1.0;
const DRAWN_ARMS_BAR_OLD_WIDTH: f32 = 0.46;
// Floats a ring: young, old and dust profile, then [young, old, dust][cos, sin, cos2, sin2].
const RING_FLOATS: u32 = 15u;
// ln 16, a Gaussian's falloff over its full width.
const FWHM: f32 = 2.7726;

struct PaintPictureParams {
  side: u32,
  arms: u32,
  points: u32,
  radiusKpc: f32,
  bar: vec4f,      // angle, half length (0: no bar), width over length, lanes' offset in half lengths
  end: vec4f,      // the disc's end: reach, ln softness, cos, sin of the angle
  endRest: vec4f,  // cos, sin of twice it, its twist in ln r
  kc: f32,
  atBarEnd: f32,   // the young profile just past the bar
}

struct Point {
  place: vec4f,    // x, y, ln width, taper
  amounts: vec4f,  // young, old, dust, dust's shift inward in widths
  course: vec4f,   // cos, sin of twice the direction, width the distance is stated in
}

struct Arm {
  first: f32,
  count: f32,
  _pad0: f32,
  _pad1: f32,
  box: vec4f,      // left, right, bottom, top
}

@group(0) @binding(0) var<uniform> params: PaintPictureParams;
@group(0) @binding(1) var<storage, read> points: array<Point>;
@group(0) @binding(2) var<storage, read> armList: array<Arm>;
@group(0) @binding(3) var<storage, read> rings: array<f32>;
// Per cell: the arms' young, old and dust sums, then the disc's young, old and dust.
@group(0) @binding(4) var<storage, read_write> sums: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> disc: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> picture: array<f32>;
// Per row and ring: two sums and a count.
@group(0) @binding(7) var<storage, read_write> rowRings: array<vec4f>;
// Ring means: young and old of the arms' part, then dust.
@group(0) @binding(8) var<storage, read_write> means: array<vec4f>;

fn softplus(value: f32) -> f32 {
  return select(log(1.0 + exp(min(value, 20.0))), value, value > 20.0);
}

fn logistic(value: f32) -> f32 {
  return 1.0 / (1.0 + exp(-value));
}

// A Gaussian of full width `w` at distance `d`.
fn gauss(distance: f32, width: f32) -> f32 {
  let share = distance / width;
  return exp(-FWHM * share * share);
}

fn placeOf(coord: vec2u) -> vec2f {
  return (vec2f(coord) + 0.5) * 2.0 / f32(params.side) - 1.0;
}

// In whole numbers up to the last step, so that the disc's rim is where the CPU put it.
fn onDisc(coord: vec2u) -> bool {
  let fromCentre = vec2i(2u * coord + 1u) - i32(params.side);
  let rim = DRAWN_ARMS_DISC * f32(params.side);
  return f32(fromCentre.x * fromCentre.x + fromCentre.y * fromCentre.y) < rim * rim;
}

fn radiusOf(point: vec2f) -> f32 {
  return max(DRAWN_ARMS_RMIN, length(point));
}

// The ring below a radius, and how far it is to the next.
fn ringPlace(radius: f32) -> vec2f {
  let last = f32(DRAWN_ARMS_RINGS - 1u);
  let exact = (1.0 - log(max(DRAWN_ARMS_RMIN, radius)) / log(DRAWN_ARMS_RMIN)) * f32(DRAWN_ARMS_RINGS) - 0.5;
  let ring = clamp(exact, 0.0, last);
  let low = min(last - 1.0, floor(ring));
  return vec2f(low, ring - low);
}

fn squareTo(point: vec2f, index: u32) -> f32 {
  let offset = point - points[index].place.xy;
  return dot(offset, offset);
}

// The nearest of the points `first..end` to `p`: its index and squared distance.
fn nearest(point: vec2f, first: u32, end: u32) -> vec2f {
  var index = first;
  var square = squareTo(point, first);
  for (var other = first + 1u; other < end; other++) {
    let distance = squareTo(point, other);
    if (distance < square) {
      index = other;
      square = distance;
    }
  }
  return vec2f(f32(index), square);
}

// One arm's young, old and dust at `p`, read off a soft neighbourhood of its nearest point: the
// nearest point alone jumps inside a bend, which drew radial streaks through the centre.
fn armAt(arm: Arm, point: vec2f, radius: f32) -> vec3f {
  let reach = 0.08 + 0.5 * radius;
  if (point.x < arm.box.x - reach || point.x > arm.box.y + reach ||
      point.y < arm.box.z - reach || point.y > arm.box.w + reach) {
    return vec3f(0.0);
  }
  let first = u32(arm.first);
  let end = first + u32(arm.count);
  let found = nearest(point, first, end);
  if (found.y >= reach * reach) {
    return vec3f(0.0);
  }
  let sigma = 0.012 + 0.09 * length(point);
  let fall = 1.0 / (2.0 * sigma * sigma);
  var total = 0.0;
  var lnWidth = 0.0;
  var taper = 0.0;
  var amounts = vec4f(0.0);
  for (var each = first; each < end; each++) {
    let past = (squareTo(point, each) - found.y) * fall;
    if (past > 20.0) {
      continue;
    }
    let weight = exp(-past);
    total += weight;
    lnWidth += weight * points[each].place.z;
    taper += weight * points[each].place.w;
    amounts += weight * points[each].amounts;
  }
  lnWidth /= total;
  taper /= total;
  amounts /= total;

  // Distance to the two stretches that meet the nearest point, + outside the curve.
  let index = u32(found.x);
  var best = 0.0;
  var side = 1.0;
  for (var back = 0u; back < 2u; back++) {
    let stretch = min(max(index + back, first + 1u) - 1u, end - 2u);
    let start = points[stretch].place.xy;
    let along = points[stretch + 1u].place.xy - start;
    let share = clamp(dot(point - start, along) / (dot(along, along) + 1e-12), 0.0, 1.0);
    let foot = start + share * along;
    let off = point - foot;
    let distance = dot(off, off);
    if (back == 0u || distance < best) {
      best = distance;
      side = select(-1.0, 1.0, dot(off, foot) >= 0.0);
    }
  }
  let dist = sqrt(best + 1e-10) * side;
  // Never thinner than a cell.
  let width = max(min(exp(lnWidth), 0.2 * radius + 0.015), 0.035 * radius);
  let inward = clamp(amounts.w, -1.0, 1.5);
  return taper * vec3f(
    softplus(amounts.x * 2.0) * gauss(dist, width * DRAWN_ARMS_YOUNG_WIDTH),
    softplus(amounts.y * 2.0) * gauss(dist, width * DRAWN_ARMS_OLD_WIDTH),
    softplus(amounts.z * 2.0) * gauss(dist + inward * width, max(width * 0.65, 0.03 * radius)),
  );
}

// The arms as the quilt is told of them: cos and sin of twice their direction, then the signed
// distance to the crest in widths over 4 (+ outside).
fn geometryAt(point: vec2f) -> vec3f {
  if (params.points == 0u) {
    return vec3f(0.0);
  }
  let found = nearest(point, 0u, params.points);
  let sigma = 0.012 + 0.09 * radiusOf(point);
  let fall = 1.0 / (2.0 * sigma * sigma);
  var total = 0.0;
  var course = vec2f(0.0);
  for (var each = 0u; each < params.points; each++) {
    let past = (squareTo(point, each) - found.y) * fall;
    if (past > 20.0) {
      continue;
    }
    let weight = exp(-past);
    total += weight;
    course += weight * points[each].course.xy;
  }
  course /= total;
  course /= max(1e-3, length(course));
  let crest = points[u32(found.x)];
  let side = select(-1.0, 1.0, dot(point, point) >= dot(crest.place.xy, crest.place.xy));
  return vec3f(course, clamp(side * sqrt(found.y) / crest.course.z, -4.0, 4.0) / 4.0);
}

@compute @workgroup_size(8, 8)
fn arms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let cell = invocation.y * params.side + invocation.x;
  var sum = vec3f(0.0);
  var geometry = vec3f(0.0);
  if (onDisc(invocation.xy)) {
    let point = placeOf(invocation.xy);
    for (var arm = 0u; arm < params.arms; arm++) {
      sum += armAt(armList[arm], point, radiusOf(point));
    }
    geometry = geometryAt(point);
  } else {
    for (var channel = 0u; channel < 5u; channel++) {
      picture[cell * 8u + channel] = 0.0;
    }
  }
  sums[cell] = vec4f(sum, 0.0);
  for (var channel = 0u; channel < 3u; channel++) {
    picture[cell * 8u + 5u + channel] = geometry[channel];
  }
}

// A ring's sums and count over one row of cells: `dust` picks what is summed.
fn sumRow(row: u32, dust: bool) {
  if (row >= params.side) {
    return;
  }
  var ringSums: array<vec4f, DRAWN_ARMS_RINGS>;
  for (var column = 0u; column < params.side; column++) {
    let coord = vec2u(column, row);
    if (!onDisc(coord)) {
      continue;
    }
    let cell = row * params.side + column;
    let place = ringPlace(radiusOf(placeOf(coord)));
    let ring = u32(place.x + floor(place.y + 0.5));
    var values = vec2f(disc[cell].z, 0.0);
    if (!dust) {
      values = 1.0 + sums[cell].xy;
    }
    ringSums[ring] += vec4f(values, 1.0, 0.0);
  }
  for (var ring = 0u; ring < DRAWN_ARMS_RINGS; ring++) {
    rowRings[row * DRAWN_ARMS_RINGS + ring] = ringSums[ring];
  }
}

fn ringTotal(ring: u32) -> vec3f {
  var total = vec3f(0.0);
  for (var row = 0u; row < params.side; row++) {
    total += rowRings[row * DRAWN_ARMS_RINGS + ring].xyz;
  }
  return total;
}

// Rings finer than a square cell hold none, and take the next ring out that does; past the last
// that does, that one.
fn ringMean(ring: u32) -> vec2f {
  for (var out = ring; out < DRAWN_ARMS_RINGS; out++) {
    let total = ringTotal(out);
    if (total.z > 0.0) {
      return total.xy / total.z;
    }
  }
  for (var back = ring; back > 0u; back--) {
    let total = ringTotal(back - 1u);
    if (total.z > 0.0) {
      return total.xy / total.z;
    }
  }
  return vec2f(0.0);
}

@compute @workgroup_size(16)
fn ringRowsArms(@builtin(global_invocation_id) invocation: vec3u) {
  sumRow(invocation.x, false);
}

@compute @workgroup_size(64)
fn ringMeansArms(@builtin(global_invocation_id) invocation: vec3u) {
  means[invocation.x] = vec4f(ringMean(invocation.x), 0.0, 0.0);
}

@compute @workgroup_size(16)
fn ringRowsDust(@builtin(global_invocation_id) invocation: vec3u) {
  sumRow(invocation.x, true);
}

@compute @workgroup_size(64)
fn ringMeansDust(@builtin(global_invocation_id) invocation: vec3u) {
  means[DRAWN_ARMS_RINGS + invocation.x] = vec4f(ringMean(invocation.x), 0.0, 0.0);
}

fn ringValue(place: vec2f, column: u32) -> f32 {
  let first = u32(place.x) * RING_FLOATS + column;
  return mix(rings[first], rings[first + RING_FLOATS], place.y);
}

fn meanAt(place: vec2f, block: u32) -> vec2f {
  let first = block + u32(place.x);
  return mix(means[first].xy, means[first + 1u].xy, place.y);
}

@compute @workgroup_size(8, 8)
fn light(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side)) || !onDisc(invocation.xy)) {
    return;
  }
  let cell = invocation.y * params.side + invocation.x;
  let point = placeOf(invocation.xy);
  let place = ringPlace(radiusOf(point));
  let around = atan2(point.y, point.x);
  let waves = vec4f(cos(around), sin(around), cos(2.0 * around), sin(2.0 * around));
  var lopsided: vec3f;
  for (var part = 0u; part < 3u; part++) {
    var sum = 0.0;
    for (var wave = 0u; wave < 4u; wave++) {
      sum += ringValue(place, 3u + part * 4u + wave) * waves[wave];
    }
    lopsided[part] = exp(sum);
  }
  let sum = sums[cell].xyz;
  // Arms take their light from between them: each ring keeps what the profile gives it.
  let mean = meanAt(place, 0u);
  disc[cell] = vec4f(
    exp(ringValue(place, 0u) - 1.5) * (1.0 + sum.x) * lopsided.x / mean.x,
    exp(ringValue(place, 1u) - 0.5) * (1.0 + sum.y) * lopsided.y / mean.y,
    exp(ringValue(place, 2u) - 0.5) * (1.0 + sum.z) * lopsided.z,
    0.0,
  );
}

fn greenMinusRed(radius: f32) -> f32 {
  var radii = DRAWN_ARMS_GR_RADII;
  var values = DRAWN_ARMS_GR;
  if (radius <= radii[0]) {
    return values[0];
  }
  for (var knot = 1u; knot < 6u; knot++) {
    if (radius <= radii[knot]) {
      return mix(values[knot - 1u], values[knot], (radius - radii[knot - 1u]) / (radii[knot] - radii[knot - 1u]));
    }
  }
  return values[5];
}

@compute @workgroup_size(8, 8)
fn finish(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side)) || !onDisc(invocation.xy)) {
    return;
  }
  let cell = invocation.y * params.side + invocation.x;
  let point = placeOf(invocation.xy);
  let radius = radiusOf(point);
  let angle = params.bar.x;
  let barLength = params.bar.y;
  let sum = sums[cell].xyz;
  var young = disc[cell].x;
  var old = disc[cell].y;
  var dust = disc[cell].z;

  if (barLength > 0.0) {
    let lengthwise = point.x * cos(angle) + point.y * sin(angle);
    let crosswise = -point.x * sin(angle) + point.y * cos(angle);
    let along = lengthwise / barLength;
    let inside = logistic((barLength - abs(lengthwise)) / 0.03);
    let lanes = inside * gauss(
      crosswise - params.bar.w * barLength * tanh(lengthwise / (DRAWN_ARMS_LANE_OFFSET * barLength)),
      max(DRAWN_ARMS_LANE_WIDTH * barLength, 0.035 * radius),
    );
    let across = crosswise / (params.bar.z * barLength);
    let round = along * along + across * across;
    let dim = 1.0 - DRAWN_ARMS_BAR_HOLLOW * exp(-round * round);
    young *= dim;
    dust = dust * dim + meanAt(ringPlace(radius), DRAWN_ARMS_RINGS).x * DRAWN_ARMS_LANE_DUST * lanes;
    // Flat along its length to near its ends.
    let squared = along * along;
    let wide = crosswise / (DRAWN_ARMS_BAR_OLD_WIDTH * barLength);
    old *= 1.0 + DRAWN_ARMS_BAR_OLD * exp(-squared * squared * squared - FWHM * wide * wide);
  }

  // The disc's end: ragged, turning with the arms.
  let turned = atan2(point.y, point.x) - params.endRest.z * log(radius);
  let reach = clamp(
    params.end.x + params.end.z * cos(turned) + params.end.w * sin(turned) +
      params.endRest.x * cos(2.0 * turned) + params.endRest.y * sin(2.0 * turned),
    0.3,
    DRAWN_ARMS_MOST_REACH,
  );
  let edge = logistic((reach - radius) / clamp(exp(params.end.y), 0.07, 0.16));
  // The arms' part of a sum does not fade where they outlast the disc.
  let faded = edge + (1.0 - edge) * (sum / (1.0 + sum));
  young *= faded.x;
  old *= faded.y;
  dust *= faded.z;
  // Coloured by where the arms are.
  let ring = greenMinusRed(radius);
  var colour = ring + params.kc * sum.x / (1.0 + sum.x);

  if (barLength > 0.0) {
    // Old light fills a bar: young stars are left only at its ends and in a ring at its heart.
    let inside = logistic((barLength - radius) / (0.08 * barLength));
    let turn = atan2(point.y, point.x) - angle;
    let lengthwise = abs(radius * cos(turn)) - barLength;
    let end = gauss(length(vec2f(lengthwise, radius * sin(turn))), 0.35 * barLength);
    let nuclear = gauss(radius - DRAWN_ARMS_NUCLEAR_RING * barLength, max(0.015, 0.06 * barLength));
    let gone = inside * (1.0 - max(end, nuclear)) * (1.0 - DRAWN_ARMS_BAR_YOUNG);
    young = young * (1.0 - gone) + nuclear * DRAWN_ARMS_RING_YOUNG * params.atBarEnd;
    colour += inside * (DRAWN_ARMS_BAR_WARMTH - (colour - ring));
  }

  let first = cell * 8u;
  picture[first] = sqrt(max(0.0, dust) + 1e-4);
  picture[first + 1u] = sqrt(max(0.0, young) + 1e-4);
  picture[first + 2u] = sqrt(max(0.0, old) + 1e-4);
  picture[first + 3u] = colour * 1.5;
  picture[first + 4u] = log(radius * params.radiusKpc) / 3.0;
}
