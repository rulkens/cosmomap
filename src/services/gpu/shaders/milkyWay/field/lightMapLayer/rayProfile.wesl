// lightMapLayer/rayProfile.wesl — a pixel ray's height over the warped disc, taken at
// the ends of equal pieces of its bounds and straight between them, so a ray may cross
// the disc not at all, once or several times. The light's taps and the dust the bulge
// stands behind are both placed by it: call profileRay first.

import package::milkyWay::field::lightMapRead::light;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::discWarp::warpHeight;
import package::milkyWay::field::lightMapLayer::central::central;

const PIECES: u32 = 16u;

var<private> rayStart: f32;
var<private> pieceLength: f32;
var<private> rayEnds: array<PieceEnd, 17>;
// The piece the taps have reached: they are asked for in order along the ray.
var<private> tapPiece: u32;

struct PieceEnd {
  // Over the disc.
  height: f32,
  // asinh of the height in old-light scale heights.
  level: f32,
  // Running from the ray's start: the integral of ds / sqrt(h^2 + heightOld^2), in which
  // taps are even, and the dust's column.
  placed: f32,
  dust: f32,
}

struct RayPoint {
  reach: f32,
  height: f32,
  placed: f32,
}

// Three cuts along the ray and the transmittance of the two stretches between them.
struct DustStairs {
  cuts: vec3<f32>,
  second: vec3<f32>,
  third: vec3<f32>,
}

// Integral of a unit-mass sech^2 in height, of standard deviation 'sigma', over a
// straight tap of length 'run' whose ends stand 'heightStart' and 'heightEnd' over the
// mid-plane. The measured profile of a disc seen edge-on (van der Kruit & Searle 1981):
// round at the plane, exponential above it. The arguments are clamped for Metal, whose
// tanh of a large one is NaN.
fn columnBetween(heightStart: f32, heightEnd: f32, sigma: f32, run: f32) -> f32 {
  let rise = heightEnd - heightStart;
  // z0 = sigma * sqrt(12) / pi.
  let scale = 1.0 / (1.1027 * sigma);
  let start = clamp(heightStart * scale, -20.0, 20.0);
  let end = clamp(heightEnd * scale, -20.0, 20.0);
  if (abs(rise) > 0.2 * sigma) {
    return 0.5 * abs(tanh(end) - tanh(start)) * run / abs(rise);
  }
  let bell = 1.0 / cosh(0.5 * (start + end));
  return 0.5 * bell * bell * scale * run;
}

fn heightOverDisc(point: vec3<f32>) -> f32 {
  let warp = DiscWarp(light.warpStrength, light.warpTwist, light.warpStartRadius, light.outerRadius);
  return point.y - warpHeight(length(point.xz), atan2(point.z, point.x), warp);
}

// The integral of ds / sqrt(h^2 + heightOld^2) over a stretch of length 'run' whose
// height runs straight from 'start' to 'end'.
fn placing(start: PieceEnd, height: f32, level: f32, run: f32) -> f32 {
  let core = light.heightOld;
  let rise = height - start.height;
  if (abs(rise) > 0.01 * core) {
    return (level - start.level) / rise * run;
  }
  let middle = 0.5 * (start.height + height) / core;
  return run / (core * sqrt(1.0 + middle * middle));
}

fn profileRay(origin: vec3<f32>, dir: vec3<f32>, bounds: vec2<f32>) {
  rayStart = bounds.x;
  pieceLength = (bounds.y - bounds.x) / f32(PIECES);
  tapPiece = 0u;
  let first = heightOverDisc(origin + dir * bounds.x);
  var below = PieceEnd(first, asinh(first / light.heightOld), 0.0, 0.0);
  rayEnds[0] = below;
  for (var piece = 1u; piece <= PIECES; piece++) {
    let height = heightOverDisc(origin + dir * (rayStart + pieceLength * f32(piece)));
    let level = asinh(height / light.heightOld);
    // The dust's sech^2 height is its z0, columnBetween's sigma times 1.1027.
    let above = PieceEnd(
      height,
      level,
      below.placed + placing(below, height, level, pieceLength),
      below.dust + columnBetween(below.height, height, central.dustHeight / 1.1027, pieceLength),
    );
    rayEnds[piece] = above;
    below = above;
  }
}

// The point at 'reach', inside the bounds.
fn pointAt(reach: f32) -> RayPoint {
  let pieces = clamp((reach - rayStart) / pieceLength, 0.0, f32(PIECES));
  let piece = min(u32(pieces), PIECES - 1u);
  let part = pieces - f32(piece);
  let start = rayEnds[piece];
  let height = mix(start.height, rayEnds[piece + 1u].height, part);
  let level = asinh(height / light.heightOld);
  return RayPoint(reach, height, start.placed + placing(start, height, level, part * pieceLength));
}

// The next tap's end, where the placing integral reaches 'placed'.
fn pointPlaced(placed: f32) -> RayPoint {
  while (tapPiece < PIECES - 1u && rayEnds[tapPiece + 1u].placed < placed) {
    tapPiece++;
  }
  let start = rayEnds[tapPiece];
  let end = rayEnds[tapPiece + 1u];
  let part = saturate((placed - start.placed) / max(end.placed - start.placed, 1e-12));
  var share = part;
  if (abs(end.height - start.height) > 0.01 * light.heightOld) {
    let height = light.heightOld * sinh(mix(start.level, end.level, part));
    share = saturate((height - start.height) / (end.height - start.height));
  }
  let reach = rayStart + pieceLength * (f32(tapPiece) + share);
  return RayPoint(reach, mix(start.height, end.height, share), placed);
}

// Where one piece has passed 'part' of its own dust.
fn reachInPiece(piece: u32, part: f32) -> f32 {
  let below = rayEnds[piece].height / central.dustHeight;
  let above = rayEnds[piece + 1u].height / central.dustHeight;
  var along = part;
  if (abs(above - below) > 0.2) {
    // tanh is clamped for Metal; the heights it is inverted against are not.
    let level = mix(tanh(clamp(below, -12.0, 12.0)), tanh(clamp(above, -12.0, 12.0)), part);
    along = saturate((atanh(clamp(level, -0.9999999, 0.9999999)) - below) / (above - below));
  }
  return rayStart + pieceLength * (f32(piece) + along);
}

// The dust along the ray as four steps of transmittance, for a column of depth 'whole'
// spread evenly in the plane. Each step takes a third of the green transmittance's fall,
// and its cut stands at the mean reach over which that third falls. A cut at one reach
// inside the third would jump from one crossing of the dust to the next, and draw a
// line across the light between them.
fn dustStairs(whole: vec3<f32>) -> DustStairs {
  let depth = max(whole.g, 1e-4);
  let fall = 1.0 - exp(-depth);
  let lows = fall * vec3<f32>(0.0, 1.0 / 3.0, 2.0 / 3.0);
  let highs = fall * vec3<f32>(1.0 / 3.0, 2.0 / 3.0, 1.0);
  let total = max(rayEnds[PIECES].dust, 1e-20);
  var reaches = vec3<f32>(0.0);
  var falls = vec3<f32>(0.0);
  for (var piece = 0u; piece < PIECES; piece++) {
    let before = rayEnds[piece].dust;
    let after = rayEnds[piece + 1u].dust;
    let mass = after - before;
    let from_ = clamp(vec3<f32>(1.0 - exp(-depth * before / total)), lows, highs);
    let held = clamp(vec3<f32>(1.0 - exp(-depth * after / total)), lows, highs) - from_;
    for (var third = 0u; third < 3u; third++) {
      if (held[third] > 0.0) {
        let share = -log(max(1.0 - from_[third] - 0.5 * held[third], 1e-7)) / depth;
        reaches[third] += held[third] * reachInPiece(piece, saturate((share * total - before) / mass));
        falls[third] += held[third];
      }
    }
  }
  let atSteps = -log(1.0 - fall * vec2<f32>(1.0 / 3.0, 2.0 / 3.0)) / depth;
  return DustStairs(
    reaches / max(falls, vec3<f32>(1e-20)),
    exp(-whole * atSteps.x),
    exp(-whole * atSteps.y),
  );
}
